import 'server-only';
import { studioCheckoutRef } from './ad-origin';
import { checkoutUrl } from './cakto-checkout';
import { buildTrialDeletionEmail, sendEmail } from './email';
import { supabaseAdmin } from './supabase-admin';
import { photoPathsIn, planPhotoCleanup } from './trial-photos';
import { TRIAL_DELETE_WARNING_DAYS, TRIAL_KEEP_DAYS, trialDeleteAt } from './trial-rules';

const DAY_MS = 24 * 60 * 60 * 1000;
const BUCKET = 'catalog-assets';
const STUDIO_PHOTOS = 'avatar_url, cover_media_url, instructions_bg_url, final_screen_bg_url, cta_bg_url';
const PAGE = 1000;

/** Teste que ninguém pagou nem liberou à mão. Repetido em TODA consulta e no
 *  próprio DELETE: se ela assinar no meio da rotina, não é apagada. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const onlyUnpaidTrial = <Q extends { eq: any; is: any; lt: any }>(query: Q, nowMs: number): Q =>
  query
    .eq('plan_status', 'trial')
    .eq('manual_plan', false)
    .eq('manual_pro', false)
    .eq('disabled', false)
    .is('cakto_plan', null)
    .is('cakto_order_id', null)
    .is('cakto_subscription_ref', null)
    .is('pro_until', null)
    .is('pro_subscription_ref', null)
    .lt('paid_until', new Date(nowMs - (TRIAL_KEEP_DAYS - TRIAL_DELETE_WARNING_DAYS) * DAY_MS).toISOString());

/** Avisa por e-mail quem terá o teste apagado e marca o dia (`trial_delete_at`).
 *  Marca antes de enviar, para não avisar em dobro; se o envio falha, desmarca:
 *  sem aviso entregue ao Resend, nada é apagado. */
export async function warnTrialDeletions(max: number, nowMs = Date.now()): Promise<{ sent: number; failed: number }> {
  const { data, error } = await onlyUnpaidTrial(
    supabaseAdmin.from('studios').select('id, slug, owner_name, billing_email, app_short_code, plan_status, preview_code, ad_origin, paid_until'),
    nowMs
  )
    .is('trial_delete_at', null)
    .not('billing_email', 'is', null)
    .not('app_short_code', 'is', null)
    .order('paid_until', { ascending: true })
    .limit(max);
  if (error) throw error;

  let sent = 0;
  let failed = 0;
  for (const s of data ?? []) {
    const deleteAt = trialDeleteAt(s.paid_until as string, nowMs);
    const { data: claimed, error: claimError } = await onlyUnpaidTrial(supabaseAdmin.from('studios').update({ trial_delete_at: deleteAt }).eq('id', s.id), nowMs)
      .is('trial_delete_at', null)
      .select('id');
    if (claimError) throw claimError;
    if (!claimed?.length) continue;

    const result = await sendEmail({
      to: s.billing_email as string,
      ...buildTrialDeletionEmail({
        name: s.owner_name || '',
        slug: s.slug,
        shortCode: s.app_short_code as string,
        deleteAt,
        checkoutUrl: checkoutUrl('mensal', studioCheckoutRef(s)),
      }),
    });
    if (result.ok) {
      sent += 1;
    } else if (result.blocked) {
      // Endereço recusado antes: o aviso não chega mesmo; segue a contagem.
      failed += 1;
    } else {
      failed += 1;
      console.error('[Trial Cleanup] Aviso falhou:', s.slug, result.error);
      await supabaseAdmin.from('studios').update({ trial_delete_at: null }).eq('id', s.id).eq('trial_delete_at', deleteAt);
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  return { sent, failed };
}

/** Fotos que os OUTROS estúdios usam. A pasta tem o nome do link, e um link
 *  trocado pode ter sido pego por outra pessoa. */
async function photosUsedByOthers(studioId: string): Promise<Set<string>> {
  const used = new Set<string>();
  for (const [table, columns, idColumn] of [
    ['studios', STUDIO_PHOTOS, 'id'],
    ['services', 'image_url, extra_photos', 'studio_id'],
  ] as const) {
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await supabaseAdmin.from(table).select(columns).neq(idColumn, studioId).order('id').range(from, from + PAGE - 1);
      if (error) throw error;
      for (const path of photoPathsIn(data)) used.add(path);
      if ((data?.length ?? 0) < PAGE) break;
    }
  }
  return used;
}

/** Apaga os testes avisados cujo dia chegou: estúdio (serviços, clientes,
 *  fichas e agendamentos vão junto), depois as fotos e o login. */
export async function deleteExpiredTrials(max: number, nowMs = Date.now()): Promise<number> {
  // Liberada à mão ou desligada depois do aviso: o aviso antigo deixa de valer.
  const { error: resetError } = await supabaseAdmin
    .from('studios')
    .update({ trial_delete_at: null })
    .eq('plan_status', 'trial')
    .not('trial_delete_at', 'is', null)
    .or('manual_plan.eq.true,manual_pro.eq.true,disabled.eq.true');
  if (resetError) throw resetError;

  const nowIso = new Date(nowMs).toISOString();
  const { data, error } = await onlyUnpaidTrial(supabaseAdmin.from('studios').select(`id, slug, auth_user_id, ${STUDIO_PHOTOS}`), nowMs)
    .lt('trial_delete_at', nowIso)
    .order('trial_delete_at', { ascending: true })
    .limit(max);
  if (error) throw error;

  let deleted = 0;
  for (const s of data ?? []) {
    // Lê as fotos antes: depois do DELETE não dá mais para saber quais eram.
    const { data: services, error: servicesError } = await supabaseAdmin.from('services').select('image_url, extra_photos').eq('studio_id', s.id);
    if (servicesError) throw servicesError;
    const { data: files, error: filesError } = await supabaseAdmin.storage.from(BUCKET).list(s.slug, { limit: PAGE });
    if (filesError) throw filesError;
    const photos = planPhotoCleanup({
      slug: s.slug,
      own: photoPathsIn([s, services]),
      folder: (files ?? []).filter((f) => f.id).map((f) => `${s.slug}/${f.name}`),
      others: await photosUsedByOthers(s.id),
    });

    const { data: gone, error: deleteError } = await onlyUnpaidTrial(supabaseAdmin.from('studios').delete().eq('id', s.id), nowMs)
      .lt('trial_delete_at', nowIso)
      .select('id');
    if (deleteError) {
      console.error('[Trial Cleanup] Estúdio não apagado:', s.slug, deleteError.message);
      continue;
    }
    if (!gone?.length) continue;
    deleted += 1;

    if (photos.length) {
      const { error: photoError } = await supabaseAdmin.storage.from(BUCKET).remove(photos);
      if (photoError) console.error('[Trial Cleanup] Fotos não apagadas:', s.slug, photoError.message);
    }
    if (s.auth_user_id) {
      const { error: authError } = await supabaseAdmin.auth.admin.deleteUser(s.auth_user_id);
      if (authError) console.error('[Trial Cleanup] Login não apagado:', s.slug, authError.message);
    }
    // Só a contagem, sem dado dela: os Números continuam sabendo quantos
    // testes acabaram sem assinar.
    const { error: logError } = await supabaseAdmin
      .from('cakto_events')
      .insert({ event: 'trial_deleted', result: 'processed', message: 'teste grátis não assinado, apagado pela rotina' });
    if (logError) console.error('[Trial Cleanup] Contagem não gravada:', logError.message);
  }
  return deleted;
}
