import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { accessDeliveryUrl, sendTelegramMessage } from '@/lib/telegram';
import {
  basicEventWithProMessage,
  canceledMessage,
  proCanceledMessage,
  proRenewalRefusedMessage,
  proRevokedMessage,
  proSaleMessage,
  renewalRefusedMessage,
  revokedMessage,
  saleMessage,
  webhookErrorMessage,
  webhookRejectedMessage,
} from '@/lib/telegram-messages';
import { markPreviewStep } from '@/lib/preview-origin';
import { checkRateLimit } from '@/lib/rate-limit';
import { trialSaleNote } from '@/lib/trial-rules';
import { assignAppShortCode } from '@/lib/short-link';
import { normalizeWhatsappBR } from '@/lib/format';
import { createSelfServeLashCatalog } from '@/lib/self-serve-catalog';
import { buildAccessEmail, sendEmail } from '@/lib/email';
import { CAKTO_ANUAL_PRICE, CAKTO_MENSAL_PRICE, CAKTO_PRO_MENSAL_PRICE, priceLabel } from '@/lib/pricing';
import { basicRevokePaidUntil, hasPaidPro, proApprovedDates, revokedUntil } from '@/lib/cakto-rules';
import {
  CAKTO_APPROVED_EVENTS,
  CAKTO_CANCELED_EVENTS,
  CAKTO_RENEWAL_REFUSED_EVENTS,
  CAKTO_REVOKE_EVENTS,
  computePaidUntil,
  extractPreviewCode,
  extractSubscriptionRef,
  isValidCaktoSecret,
  pick,
  resolveCaktoProduct,
  type CaktoPlan,
  type Json,
} from '@/lib/cakto';

/** POST /api/billing/cakto-webhook
 *
 *  Webhook da Cakto: ativa, renova, cancela e corta o acesso dos estúdios
 *  (`studios.plan_status` + `paid_until`), e o LashAgenda Pro (`pro_until`,
 *  parte 2 — docs/plano/PARTE2_PLANO_PRO.md). O Pro inclui o básico: comprar
 *  o Pro estende também `paid_until`; evento do básico nunca tira o Pro.
 *
 *  A Cakto NÃO reenvia evento que falhou — por isso responde 200 sempre que o
 *  segredo é válido (o resultado real fica em `cakto_events`), e todo
 *  payload é salvo (sem o segredo) pra conferir e corrigir à mão. */

type LogResult = 'processed' | 'ignored' | 'rejected' | 'error';

interface StudioRow {
  id: string;
  slug: string;
  owner_name: string | null;
  plan_status: string;
  paid_until: string | null;
  whatsapp: string | null;
  app_short_code: string | null;
  cakto_plan: CaktoPlan | null;
  pro_until: string | null;
  trial_started_at: string | null;
}

const STUDIO_COLUMNS =
  'id, slug, owner_name, plan_status, paid_until, whatsapp, app_short_code, cakto_plan, pro_until, trial_started_at';

/** Nunca pagou: veio da prévia ou do teste grátis. A compra dela é venda nova
 *  (avisa a dona e manda o acesso), não renovação. */
const neverPaid = (order: StudioRow) => order.plan_status === 'preview' || order.plan_status === 'trial';

async function logEvent(row: {
  event: string | null;
  cakto_order_id: string | null;
  dedupe_key: string | null;
  slug?: string | null;
  result: LogResult;
  message: string;
  payload: Json;
}) {
  const { error } = await supabaseAdmin.from('cakto_events').insert({ ...row, slug: row.slug ?? null });
  if (error) console.error('[Cakto Webhook] Falha ao gravar log:', error, row.message);
}

async function findOrder(column: string, value: string | null): Promise<StudioRow | null> {
  if (!value) return null;
  const { data } = await supabaseAdmin
    .from('studios')
    .select(STUDIO_COLUMNS)
    .eq(column, value)
    .order('updated_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  return (data as StudioRow | null) ?? null;
}

/** "Aprovada" atrasada chegando depois de um reembolso/chargeback do MESMO
 *  pedido não pode devolver o acesso. */
async function wasRevoked(caktoOrderId: string | null): Promise<boolean> {
  if (!caktoOrderId) return false;
  const { data: revoked } = await supabaseAdmin
    .from('cakto_events')
    .select('id')
    .eq('cakto_order_id', caktoOrderId)
    .in('event', Array.from(CAKTO_REVOKE_EVENTS))
    .eq('result', 'processed')
    .limit(1)
    .maybeSingle();
  return Boolean(revoked);
}

/** Estúdio de um pedido que já passou por aqui (reembolso do Pro sem `sck` e
 *  sem assinatura no payload: o número do pedido do Pro não fica no estúdio). */
async function findOrderByPastEvent(caktoOrderId: string | null): Promise<StudioRow | null> {
  if (!caktoOrderId) return null;
  const { data } = await supabaseAdmin
    .from('cakto_events')
    .select('slug')
    .eq('cakto_order_id', caktoOrderId)
    .eq('result', 'processed')
    .not('slug', 'is', null)
    .order('received_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  return data?.slug ? findOrder('slug', data.slug as string) : null;
}

/** Botão do aviso de venda: abre a mensagem de acesso pronta no WhatsApp
 *  (2026-12-23, reserva para quando o e-mail não chega). */
const deliveryButton = (slug: string) => ({ text: '💬 Enviar acesso no WhatsApp', url: accessDeliveryUrl(slug) });

type Done = (result: LogResult, message: string, slug?: string | null) => Promise<NextResponse>;

/** LashAgenda Pro (parte 2, P3). Vendido só dentro do app, com o `sck` do
 *  estúdio — sem achar o estúdio, NÃO cria catálogo (vira erro para conferir
 *  à mão; o admin ativa pelo "+1 mês Pro"). Nunca mexe em `cakto_plan` /
 *  `cakto_subscription_ref` (são do básico). */
async function handlePro(input: {
  order: StudioRow | null;
  event: string;
  isApproved: boolean;
  isCanceled: boolean;
  isRevoke: boolean;
  caktoOrderId: string | null;
  subscriptionRef: string | null;
  previewCode: string | null;
  data: Json;
  done: Done;
}): Promise<NextResponse> {
  const { event, isApproved, isCanceled, isRevoke, caktoOrderId, subscriptionRef, previewCode, data, done } = input;
  const order = input.order || (isRevoke ? await findOrderByPastEvent(caktoOrderId) : null);
  if (!order) return done('error', `Pro: evento ${event} sem catálogo encontrado (sck=${previewCode ?? '-'}) — ativar à mão no admin`);

  if (isRevoke) {
    // Corta só o Pro, na hora. O básico fica como está (conferir à mão).
    await supabaseAdmin.from('studios').update({ pro_until: revokedUntil() }).eq('id', order.id);
    await sendTelegramMessage(
      proRevokedMessage({ kind: event === 'refund' ? 'refund' : 'chargeback', name: order.owner_name, slug: order.slug, paidUntil: order.paid_until, at: new Date() })
    );
    return done('processed', `Pro cortado (${event})`, order.slug);
  }

  if (isCanceled) {
    // Pro já cortado (reembolso/chargeback) ou vencido: a Cakto manda o
    // cancelamento da assinatura junto (visto na compra-teste de 2026-12-17).
    // Ignora, senão o card "Meu plano" de quem ainda paga o básico diria
    // "cancelada" sem motivo. O aviso do corte já foi para o Telegram.
    if (!hasPaidPro(order)) return done('ignored', 'Pro: cancelamento com o Pro já cortado ou vencido', order.slug);
    // Para de renovar; ela usa o Pro até `pro_until`.
    await supabaseAdmin.from('studios').update({ plan_status: 'canceled' }).eq('id', order.id);
    await sendTelegramMessage(proCanceledMessage({ name: order.owner_name, slug: order.slug, proUntil: order.pro_until }));
    return done('processed', 'Pro cancelado (mantido até pro_until)', order.slug);
  }

  if (!isApproved) {
    await supabaseAdmin.from('studios').update({ plan_status: 'suspended' }).eq('id', order.id);
    await sendTelegramMessage(proRenewalRefusedMessage({ name: order.owner_name, slug: order.slug, proUntil: order.pro_until }));
    return done('processed', 'Pro: renovação recusada (pro_until decide quando acaba)', order.slug);
  }

  if (await wasRevoked(caktoOrderId)) return done('ignored', 'Pro: aprovação de um pedido já reembolsado/estornado', order.slug);

  const isNewPro = !hasPaidPro(order);
  const dates = proApprovedDates(order);
  const updates: Record<string, unknown> = {
    plan_status: 'active',
    preview_expires_at: null,
    pro_until: dates.pro_until,
    paid_until: dates.paid_until,
  };
  if (subscriptionRef) updates.pro_subscription_ref = subscriptionRef;
  const buyerEmail = pick(data, ['customer', 'email'])?.toLowerCase() ?? null;
  if (buyerEmail) updates.billing_email = buyerEmail;

  const { error: updateError } = await supabaseAdmin.from('studios').update(updates).eq('id', order.id);
  if (updateError) {
    console.error('[Cakto Webhook] Erro ao ativar o Pro:', updateError);
    return done('error', `erro ao ativar o Pro em ${order.slug}: ${updateError.message}`, order.slug);
  }
  if (neverPaid(order)) await markPreviewStep(order.id, 'paid_at');
  const shortCode = order.app_short_code || (await assignAppShortCode(order.id));

  // Comprou o Pro direto de uma prévia ou do teste: primeira ativação, manda o acesso.
  let emailNote = '';
  if (neverPaid(order)) {
    if (buyerEmail && shortCode) {
      const mail = buildAccessEmail({ name: order.owner_name || pick(data, ['customer', 'name']) || 'Lash Designer', slug: order.slug, shortCode });
      const sent = await sendEmail({ to: buyerEmail, ...mail });
      emailNote = sent.ok ? ' · e-mail de acesso enviado' : sent.blocked ? ' · e-mail NÃO enviado: esse endereço já foi recusado antes' : ` · e-mail FALHOU (${sent.error})`;
    } else {
      emailNote = ` · e-mail não enviado (${buyerEmail ? 'sem código curto' : 'compra sem e-mail'})`;
    }
  }

  if (isNewPro) {
    await sendTelegramMessage(
      proSaleMessage({
        priceLabel: priceLabel(CAKTO_PRO_MENSAL_PRICE),
        name: order.owner_name || pick(data, ['customer', 'name']),
        slug: order.slug,
        basicPlan: neverPaid(order) ? null : order.cakto_plan,
        basicPaidUntil: order.paid_until,
        trialNote: neverPaid(order) ? trialSaleNote(order.trial_started_at) : '',
        at: new Date(),
      }),
      neverPaid(order) ? deliveryButton(order.slug) : undefined
    );
  }
  return done('processed', `Pro ${isNewPro ? 'ativado' : 'renovado'} até ${dates.pro_until}${emailNote}`, order.slug);
}

export async function POST(request: Request) {
  const raw = await request.text();
  let payload: Json = null;
  try {
    payload = JSON.parse(raw);
  } catch {
    payload = null;
  }

  const secret = typeof payload?.secret === 'string' ? payload.secret : '';
  // O segredo nunca vai pro log.
  const safePayload: Json = payload && typeof payload === 'object' ? { ...payload, secret: undefined } : { raw: raw.slice(0, 5000) };
  const data: Json = payload?.data ?? null;
  const event = pick(payload, ['event']);
  const caktoOrderId = pick(data, ['id']);
  const paidAt = pick(data, ['paidAt'], ['paid_at'], ['approvedDate'], ['approved_at']);
  const dedupeKey = event && caktoOrderId ? `${event}:${caktoOrderId}:${paidAt ?? ''}` : null;

  const base = { event, cakto_order_id: caktoOrderId, dedupe_key: dedupeKey, payload: safePayload };

  if (!isValidCaktoSecret(secret)) {
    await logEvent({ ...base, result: 'rejected', message: 'secret inválido ou CAKTO_WEBHOOK_SECRET ausente' });
    // F12.4: avisa, mas no máximo 1 vez por hora (chamadas repetidas não
    // viram enxurrada no Telegram).
    if (await checkRateLimit('telegram:cakto-rejected', 1, 60 * 60)) {
      await sendTelegramMessage(webhookRejectedMessage(new Date()));
    }
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  const done = async (result: LogResult, message: string, slug?: string | null) => {
    await logEvent({ ...base, result, message, slug });
    // F12.4: a Cakto não reenvia — erro aqui precisa de olho humano na hora.
    if (result === 'error') await sendTelegramMessage(webhookErrorMessage({ event, detail: message, slug, at: new Date() }));
    return NextResponse.json({ ok: result !== 'error', result, message });
  };

  try {
    if (!event || !data) return done('ignored', 'evento sem dados');

    const isApproved = CAKTO_APPROVED_EVENTS.has(event);
    const isCanceled = CAKTO_CANCELED_EVENTS.has(event);
    const isRefused = CAKTO_RENEWAL_REFUSED_EVENTS.has(event);
    const isRevoke = CAKTO_REVOKE_EVENTS.has(event);
    if (!isApproved && !isCanceled && !isRefused && !isRevoke) {
      return done('ignored', `evento ${event} não altera acesso`);
    }

    // Produto fora do mapa = outro produto da mesma conta Cakto (ex: Manual
    // da Lash). Nunca libera nada por padrão.
    const product = resolveCaktoProduct(data);
    if (!product) return done('ignored', `produto fora do CAKTO_PRODUCT_MAP (${pick(data, ['product', 'id']) ?? '?'})`);

    // Idempotência: o mesmo evento do mesmo pagamento chegando 2x não pode
    // estender `paid_until` 2x.
    if (dedupeKey) {
      const { data: previous } = await supabaseAdmin
        .from('cakto_events')
        .select('id')
        .eq('dedupe_key', dedupeKey)
        .eq('result', 'processed')
        .limit(1)
        .maybeSingle();
      if (previous) return done('ignored', 'evento repetido (já processado)');
    }

    const subscriptionRef = extractSubscriptionRef(data);
    const previewCode = extractPreviewCode(data);

    let order =
      (await findOrder('preview_code', previewCode)) ||
      (await findOrder(product === 'pro_mensal' ? 'pro_subscription_ref' : 'cakto_subscription_ref', subscriptionRef)) ||
      (await findOrder('cakto_order_id', caktoOrderId));

    // Teste grátis: ela ainda não pagou nada, então cancelar ou recusar uma
    // cobrança não pode encerrar o teste.
    if (!isApproved && order?.plan_status === 'trial') {
      return done('ignored', `evento ${event} durante o teste grátis (nada pago ainda)`, order.slug);
    }

    if (product === 'pro_mensal') {
      return await handlePro({ order, event, isApproved, isCanceled, isRevoke, caktoOrderId, subscriptionRef, previewCode, data, done });
    }
    const plan: CaktoPlan = product;

    // Evento do básico com o Pro pago valendo: o acesso não muda (o Pro
    // inclui o básico — ex.: ela cancelou o mensal depois de passar pro Pro).
    if (!isApproved && order && hasPaidPro(order)) {
      const what = isRevoke ? (event === 'refund' ? 'refund' : 'chargeback') : isCanceled ? 'canceled' : 'refused';
      if (isRevoke) {
        await supabaseAdmin.from('studios').update({ paid_until: basicRevokePaidUntil(order) }).eq('id', order.id);
      }
      await sendTelegramMessage(basicEventWithProMessage({ what, name: order.owner_name, slug: order.slug, proUntil: order.pro_until }));
      return done('processed', `básico: ${event} — ela segue no Pro (até ${order.pro_until})`, order.slug);
    }

    if (!isApproved) {
      if (!order) return done('error', `evento ${event} sem catálogo encontrado (sck=${previewCode ?? '-'})`);

      if (isRevoke) {
        // `paid_until` já ANTES da folga (`CAKTO_GRACE_MS`): reembolso corta
        // na hora — gravar só "agora" deixava o menu mais 3 dias no ar
        // (achado no teste local, 2026-11-17).
        await supabaseAdmin
          .from('studios')
          .update({
            paid_until: revokedUntil(),
            plan_status: 'canceled',
          })
          .eq('id', order.id);
        await sendTelegramMessage(
          revokedMessage({ kind: event === 'refund' ? 'refund' : 'chargeback', name: order.owner_name, slug: order.slug, at: new Date() })
        );
        return done('processed', `acesso cortado (${event})`, order.slug);
      }

      if (isCanceled) {
        // Mantém `paid_until`: ela usa até o fim do período que já pagou.
        await supabaseAdmin.from('studios').update({ plan_status: 'canceled' }).eq('id', order.id);
        await sendTelegramMessage(canceledMessage({ name: order.owner_name, slug: order.slug, paidUntil: order.paid_until }));
        return done('processed', 'assinatura cancelada (acesso mantido até paid_until)', order.slug);
      }

      // Renovação recusada
      await supabaseAdmin.from('studios').update({ plan_status: 'suspended' }).eq('id', order.id);
      await sendTelegramMessage(renewalRefusedMessage({ name: order.owner_name, slug: order.slug, paidUntil: order.paid_until }));
      return done('processed', 'renovação recusada (suspenso; paid_until decide quando sai do ar)', order.slug);
    }

    // ---- Pagamento aprovado ----
    if (await wasRevoked(caktoOrderId)) return done('ignored', 'aprovação de um pedido já reembolsado/estornado', order?.slug);

    const buyerName = pick(data, ['customer', 'name']) || 'Lash Designer';
    const buyerEmail = pick(data, ['customer', 'email'])?.toLowerCase() ?? null;
    const buyerPhone = pick(data, ['customer', 'phone'], ['customer', 'cellphone'], ['customer', 'mobile']);

    let createdWithoutPreview = false;
    if (!order) {
      // Compra sem prévia encontrada (comprou direto, ou o `sck` não veio):
      // cria o catálogo pelo nome da compradora — a venda nunca se perde.
      const created = await createSelfServeLashCatalog({
        name: buyerName,
        asPreview: false,
        acquisitionSource: previewCode ? 'cakto_previa_nao_encontrada' : 'cakto_sem_previa',
        whatsappNumber: buyerPhone || '',
        allowSlugSuffix: true,
      });
      if (!created.ok) return done('error', `compra aprovada mas não consegui criar o catálogo (${created.reason}) — criar à mão`);
      order = await findOrder('preview_code', created.previewCode);
      if (!order) return done('error', 'catálogo criado mas não encontrado logo depois — conferir à mão');
      createdWithoutPreview = true;
    }

    const isFirstActivation = createdWithoutPreview || neverPaid(order);
    const updates: Record<string, unknown> = {
      plan_status: 'active',
      preview_expires_at: null,
      paid_until: computePaidUntil(plan, order.paid_until),
      cakto_plan: plan,
      cakto_order_id: caktoOrderId,
    };
    if (subscriptionRef) updates.cakto_subscription_ref = subscriptionRef;
    if (buyerEmail) updates.billing_email = buyerEmail;
    if (buyerPhone && !order.whatsapp) updates.whatsapp = normalizeWhatsappBR(buyerPhone);

    const { error: updateError } = await supabaseAdmin.from('studios').update(updates).eq('id', order.id);
    if (updateError) {
      console.error('[Cakto Webhook] Erro ao ativar:', updateError);
      return done('error', `erro ao ativar catálogo ${order.slug}: ${updateError.message}`, order.slug);
    }

    if (isFirstActivation) await markPreviewStep(order.id, 'paid_at');
    const shortCode = order.app_short_code || (await assignAppShortCode(order.id));

    // E-mail de acesso só na primeira ativação (renovação não reenvia). Falha
    // não derruba nada: fica anotada no log do evento.
    let emailNote = '';
    if (isFirstActivation) {
      if (buyerEmail && shortCode) {
        const mail = buildAccessEmail({ name: order.owner_name || buyerName, slug: order.slug, shortCode });
        const sent = await sendEmail({ to: buyerEmail, ...mail });
        emailNote = sent.ok ? ' · e-mail de acesso enviado' : sent.blocked ? ' · e-mail NÃO enviado: esse endereço já foi recusado antes' : ` · e-mail FALHOU (${sent.error})`;
      } else {
        emailNote = ` · e-mail não enviado (${buyerEmail ? 'sem código curto' : 'compra sem e-mail'})`;
      }
    }

    if (isFirstActivation) {
      await sendTelegramMessage(
        saleMessage({
          plan,
          priceLabel: priceLabel(plan === 'anual' ? CAKTO_ANUAL_PRICE : CAKTO_MENSAL_PRICE),
          buyerName,
          slug: order.slug,
          withoutPreview: createdWithoutPreview,
          trialNote: trialSaleNote(order.trial_started_at),
          emailNote: emailNote.replace(/^ · /, ''),
          at: new Date(),
        }),
        deliveryButton(order.slug)
      );
    }

    return done('processed', `${isFirstActivation ? 'ativado' : 'renovado'} (${plan}) até ${updates.paid_until}${emailNote}`, order.slug);
  } catch (error) {
    console.error('[Cakto Webhook Exception]:', error);
    return done('error', `exceção: ${error instanceof Error ? error.message : String(error)}`);
  }
}
