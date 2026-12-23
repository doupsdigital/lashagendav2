import 'server-only';
import { supabaseAdmin } from '../supabase-admin';
import { hasPaidAccess, isAccessLapsed, isPreviewExpired } from '../studio-access';
import { CAKTO_ANUAL_PRICE, CAKTO_MENSAL_PRICE, CAKTO_PRO_MENSAL_PRICE } from '../pricing';
import { hasPaidPro } from '../cakto-rules';
import { computeAdminMetrics, computeAdNumbers, type AdminMetrics, type AdNumbers, type MetricsStudio, type PreviewLogRow } from './metrics';

const DAY_MS = 86400000;

/** Prévias dos últimos 90 dias, por anúncio: prazo folgado para a assinatura
 *  que vem depois do teste ainda aparecer. Lê em páginas (o Supabase corta em
 *  1000 linhas por vez). null = migração da origem ainda não rodada. */
export async function getAdNumbers(nowMs = Date.now()): Promise<AdNumbers[] | null> {
  const PAGE = 1000;
  const since = new Date(nowMs - 90 * DAY_MS).toISOString();
  const rows: PreviewLogRow[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabaseAdmin
      .from('preview_log')
      .select('created_at, origin, trial_at, paid_at')
      .gte('created_at', since)
      .not('origin', 'is', null)
      .order('id')
      .range(from, from + PAGE - 1);
    if (error) {
      console.warn('[Admin Metrics] origem das prévias indisponível:', error.message);
      return null;
    }
    rows.push(...(data as PreviewLogRow[]));
    if (data.length < PAGE) return computeAdNumbers(rows);
  }
}

/** Busca o que os números do admin precisam (F12.1) e calcula. */
export async function getAdminMetrics(nowMs = Date.now()): Promise<AdminMetrics> {
  const since = new Date(nowMs - 31 * DAY_MS).toISOString();
  const [studiosRes, eventsRes, logRes, deletedRes] = await Promise.all([
    supabaseAdmin
      .from('studios')
      .select('plan_status, cakto_plan, paid_until, manual_plan, created_at, acquisition_source, preview_expires_at, pro_until, trial_started_at'),
    supabaseAdmin.from('cakto_events').select('event, result, received_at').gte('received_at', since).limit(5000),
    supabaseAdmin.from('preview_log').select('created_at').gte('created_at', since).limit(20000),
    supabaseAdmin.from('cakto_events').select('id', { count: 'exact', head: true }).eq('event', 'trial_deleted'),
  ]);
  if (studiosRes.error) throw studiosRes.error;
  if (eventsRes.error) throw eventsRes.error;
  if (logRes.error) console.warn('[Admin Metrics] preview_log indisponível:', logRes.error.message);

  const studios: MetricsStudio[] = (studiosRes.data || []).map((s) => ({
    plan_status: s.plan_status,
    cakto_plan: s.cakto_plan,
    manual_plan: s.manual_plan,
    created_at: s.created_at,
    from_preview: s.acquisition_source === 'lp_preview',
    paid: hasPaidAccess(s, nowMs),
    pro: hasPaidPro(s, nowMs),
    lapsed: isAccessLapsed(s, nowMs),
    trial_started: Boolean(s.trial_started_at),
    preview_live: s.plan_status === 'preview' && !isPreviewExpired(s, nowMs),
  }));

  return computeAdminMetrics({
    studios,
    events: eventsRes.data || [],
    previewLog: logRes.error ? null : (logRes.data || []).map((r) => r.created_at as string),
    trialsDeleted: deletedRes.count ?? 0,
    nowMs,
    mensalPrice: CAKTO_MENSAL_PRICE,
    anualPrice: CAKTO_ANUAL_PRICE,
    proPrice: CAKTO_PRO_MENSAL_PRICE,
  });
}
