/** Números gerais do admin (F12.1). Arquivo puro (sem imports): o
 *  `scripts/test-admin-metrics.mjs` roda direto no Node. A busca no banco
 *  fica em `metrics-service.ts`, que já entrega `paid`/`lapsed` calculados
 *  pelas regras de `studio-access.ts`. */

export interface MetricsStudio {
  plan_status: 'preview' | 'trial' | 'active' | 'suspended' | 'canceled';
  cakto_plan: 'mensal' | 'anual' | null;
  manual_plan: boolean;
  created_at: string;
  /** Nasceu de uma prévia da página de venda (`acquisition_source = lp_preview`). */
  from_preview: boolean;
  /** Acesso pago em dia (`hasPaidAccess`). */
  paid: boolean;
  /** Pro PAGO em dia (`pro_until` + folga; o "Pro à mão" não conta). */
  pro: boolean;
  /** Já pagou e venceu (`isAccessLapsed`). */
  lapsed: boolean;
  /** Prévia ainda dentro das 24h. */
  preview_live: boolean;
  /** Começou o teste grátis (continua true depois que paga). */
  trial_started?: boolean;
}

export interface MetricsEvent {
  event: string | null;
  result: string;
  received_at: string;
}

export interface WindowNumbers {
  previews: number;
  approved: number;
  renewals: number;
  cancels: number;
  refunds: number;
}

export interface AdminMetrics {
  payingMensal: number;
  payingAnual: number;
  /** Pagantes do Pro (contadas só aqui, não no mensal/anual). */
  payingPro: number;
  manual: number;
  lapsed: number;
  previewsLive: number;
  /** Teste grátis (2026-12-23): rodando, acabados sem assinar e os que viraram
   *  assinatura. Teste nunca conta como pagante, receita ou vencido. */
  trialsLive: number;
  trialsEnded: number;
  trialsConverted: number;
  /** Receita mensal estimada: mensal × preço + anual × preço / 12 + Pro × preço. */
  mrr: number;
  d7: WindowNumbers;
  d30: WindowNumbers;
  /** false = `preview_log` ainda não existe: prévias contadas só entre as que
   *  sobraram no banco (as vencidas e não pagas já foram apagadas). */
  previewsExact: boolean;
  /** Compras aprovadas ÷ prévias, em 30 dias (null sem prévia). */
  conversion30: number | null;
  /** Últimos 14 dias, do mais antigo ao de hoje (fuso de São Paulo). */
  daily: { day: string; previews: number; approved: number }[];
}

/** Linha do `preview_log` com a origem. `origin` null = prévia de antes de
 *  guardarmos a origem: fica fora da tabela por anúncio. */
export interface PreviewLogRow {
  created_at: string;
  origin: { utm_campaign?: string; utm_term?: string; utm_content?: string } | null;
  trial_at: string | null;
  paid_at: string | null;
}

export interface AdNumbers {
  key: string;
  /** null = chegou sem marca de anúncio. */
  ad: string | null;
  campaign: string | null;
  adset: string | null;
  previews: number;
  trials: number;
  paid: number;
}

/** Por anúncio: quantas prévias ele trouxe e, DESSAS, quantas viraram teste e
 *  primeira assinatura (mesmo semanas depois). Mais assinaturas primeiro. */
export function computeAdNumbers(rows: PreviewLogRow[]): AdNumbers[] {
  const byAd = new Map<string, AdNumbers>();
  for (const row of rows) {
    if (!row.origin) continue;
    const { utm_campaign: campaign = null, utm_term: adset = null, utm_content: ad = null } = row.origin;
    const known = Boolean(campaign || adset || ad);
    const key = known ? JSON.stringify([campaign, adset, ad]) : 'sem-anuncio';
    const item = byAd.get(key) ?? { key, ad: known ? ad || '(sem nome)' : null, campaign, adset, previews: 0, trials: 0, paid: 0 };
    item.previews += 1;
    if (row.trial_at) item.trials += 1;
    if (row.paid_at) item.paid += 1;
    byAd.set(key, item);
  }
  return [...byAd.values()].sort((a, b) => b.paid - a.paid || b.trials - a.trials || b.previews - a.previews || a.key.localeCompare(b.key));
}

const DAY_MS = 86400000;

export function spDay(iso: string | number | Date): string {
  return new Date(iso).toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
}

const APPROVED = new Set(['purchase_approved']);
const RENEWED = new Set(['subscription_renewed']);
const CANCELED = new Set(['subscription_canceled', 'subscription_cancelled']);
const REFUNDED = new Set(['refund', 'chargeback']);

export function computeAdminMetrics(input: {
  studios: MetricsStudio[];
  events: MetricsEvent[];
  /** Instantes do `preview_log`; null se a tabela ainda não existe. */
  previewLog: string[] | null;
  /** Testes não assinados já apagados pela rotina (só a contagem). */
  trialsDeleted?: number;
  nowMs: number;
  mensalPrice: number;
  anualPrice: number;
  proPrice: number;
}): AdminMetrics {
  const { studios, events, previewLog, nowMs } = input;
  const paying = studios.filter((s) => s.paid && !s.manual_plan && s.plan_status !== 'preview' && s.plan_status !== 'trial');
  const payingPro = paying.filter((s) => s.pro).length;
  const payingMensal = paying.filter((s) => !s.pro && s.cakto_plan !== 'anual').length;
  const payingAnual = paying.filter((s) => !s.pro && s.cakto_plan === 'anual').length;

  const previewTimes = previewLog ?? studios.filter((s) => s.from_preview).map((s) => s.created_at);
  const processed = events.filter((e) => e.result === 'processed');

  const windowNumbers = (days: number): WindowNumbers => {
    const since = nowMs - days * DAY_MS;
    const inWin = (iso: string) => {
      const t = Date.parse(iso);
      return Number.isFinite(t) && t >= since && t <= nowMs;
    };
    const count = (set: Set<string>) => processed.filter((e) => e.event && set.has(e.event) && inWin(e.received_at)).length;
    return {
      previews: previewTimes.filter(inWin).length,
      approved: count(APPROVED),
      renewals: count(RENEWED),
      cancels: count(CANCELED),
      refunds: count(REFUNDED),
    };
  };
  const d7 = windowNumbers(7);
  const d30 = windowNumbers(30);

  const daily: AdminMetrics['daily'] = [];
  for (let i = 13; i >= 0; i -= 1) {
    const day = spDay(nowMs - i * DAY_MS);
    daily.push({
      day,
      previews: previewTimes.filter((t) => spDay(t) === day).length,
      approved: processed.filter((e) => e.event && APPROVED.has(e.event) && spDay(e.received_at) === day).length,
    });
  }

  return {
    payingMensal,
    payingAnual,
    payingPro,
    manual: studios.filter((s) => s.manual_plan).length,
    lapsed: studios.filter((s) => s.lapsed && !s.manual_plan && s.plan_status !== 'preview' && s.plan_status !== 'trial').length,
    previewsLive: studios.filter((s) => s.plan_status === 'preview' && s.preview_live).length,
    trialsLive: studios.filter((s) => s.plan_status === 'trial' && !s.manual_plan && s.paid).length,
    trialsEnded: studios.filter((s) => s.plan_status === 'trial' && !s.manual_plan && !s.paid).length + (input.trialsDeleted ?? 0),
    trialsConverted: studios.filter((s) => s.trial_started && s.plan_status !== 'trial').length,
    mrr: Math.round((payingMensal * input.mensalPrice + (payingAnual * input.anualPrice) / 12 + payingPro * input.proPrice) * 100) / 100,
    d7,
    d30,
    previewsExact: previewLog !== null,
    conversion30: d30.previews > 0 ? d30.approved / d30.previews : null,
    daily,
  };
}
