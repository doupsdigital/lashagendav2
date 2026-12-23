/** Regras centrais de "o que este estúdio pode/está fazendo agora" (F2.2).
 *  Arquivo puro (sem `server-only`) — usado pelo servidor e por componentes.
 *  Fonte única: nenhuma tela ou rota decide isso sozinha a partir das colunas. */
import type { PlanStatus } from '@/types/studio';

/** Mesma folga do webhook da Cakto (`CAKTO_GRACE_MS` em `lib/cakto.ts`,
 *  arquivo server-only — por isso repetida aqui). Uma renovação que atrase
 *  uns dias não tira o estúdio do ar. */
export const ACCESS_GRACE_MS = 3 * 24 * 60 * 60 * 1000;

export interface StudioAccessFields {
  plan_status: PlanStatus;
  paid_until: string | null;
  manual_plan: boolean;
  disabled: boolean;
  agenda_paused?: boolean;
  preview_expires_at?: string | null;
  /** Plano Pro (parte 2). Opcionais: estúdio sem as colunas = sem Pro. */
  pro_until?: string | null;
  manual_pro?: boolean;
}

/** Funcionalidades separadas por plano. Desde a parte 2 (2026-12-17,
 *  docs/plano/PARTE2_PLANO_PRO.md) a ficha da cliente e os relatórios são do
 *  **Pro**; o resto é do básico. Fonte única: nenhuma tela ou rota decide
 *  isso sozinha. */
/** `deposit`: sinal contra falta (parte 2 D). `loyalty`: cartão fidelidade (parte 2 H). */
export type StudioFeature = 'booking' | 'clients' | 'client_records' | 'reports' | 'deposit' | 'loyalty' | 'push';

const PRO_FEATURES: ReadonlySet<StudioFeature> = new Set<StudioFeature>(['client_records', 'reports', 'deposit', 'loyalty']);

export function isProFeature(feature: StudioFeature): boolean {
  return PRO_FEATURES.has(feature);
}

type ProFields = Pick<StudioAccessFields, 'pro_until' | 'manual_pro'>;

/** Tem o Pro agora: liberado à mão, ou `pro_until` (com a mesma folga do
 *  básico) ainda não passou. Decide pela data, como o básico: cancelar
 *  mantém o Pro até o fim do período pago. */
export function hasProAccess(studio: ProFields | null | undefined, nowMs = Date.now()): boolean {
  if (!studio) return false;
  if (studio.manual_pro) return true;
  if (!studio.pro_until) return false;
  const t = new Date(studio.pro_until).getTime();
  return Number.isFinite(t) && t + ACCESS_GRACE_MS >= nowMs;
}

export function studioHasFeature(studio: ProFields | null | undefined, feature: StudioFeature, nowMs = Date.now()): boolean {
  return isProFeature(feature) ? hasProAccess(studio, nowMs) : true;
}

/** Prévia gratuita de 24h (página de venda), ainda não paga. */
export interface PreviewFields {
  plan_status?: PlanStatus | null;
  preview_expires_at?: string | null;
}

export function isPreviewStudio(studio: PreviewFields | null | undefined): boolean {
  return studio?.plan_status === 'preview';
}

/** Teste grátis (rodando ou já acabado), ainda sem pagar. O acesso dele sai de
 *  `hasPaidAccess`; use isto onde teste ≠ pagante (números, avisos, telas). */
export function isTrialStudio(studio: Pick<PreviewFields, 'plan_status'> | null | undefined): boolean {
  return studio?.plan_status === 'trial';
}

export function isPreviewExpired(
  studio: PreviewFields | null | undefined,
  nowMs = Date.now()
): boolean {
  if (!isPreviewStudio(studio)) return false;
  if (!studio?.preview_expires_at) return true;
  const t = new Date(studio.preview_expires_at).getTime();
  return !Number.isFinite(t) || t <= nowMs;
}

/** Já pagou alguma vez e o período pago (com folga) acabou. Decide pela
 *  data, não pelo status: cancelar mantém tudo no ar até `paid_until`, e um
 *  evento perdido do webhook não derruba ninguém. Liberação manual do admin
 *  nunca vence. Prévia não entra aqui (tem regra própria). O teste grátis
 *  acaba na data, sem a folga (que é para renovação atrasada). */
export function isAccessLapsed(
  studio: Pick<StudioAccessFields, 'plan_status' | 'paid_until' | 'manual_plan'>,
  nowMs = Date.now()
): boolean {
  if (studio.manual_plan) return false;
  if (studio.plan_status === 'preview') return false;
  if (!studio.paid_until) return true;
  const t = new Date(studio.paid_until).getTime();
  const grace = studio.plan_status === 'trial' ? 0 : ACCESS_GRACE_MS;
  return !Number.isFinite(t) || t + grace < nowMs;
}

/** App completo agora: pagante em dia, teste grátis rodando ou liberado à mão
 *  pelo admin. Para separar o teste, `isTrialStudio`. */
export function hasPaidAccess(studio: Pick<StudioAccessFields, 'plan_status' | 'paid_until' | 'manual_plan'>, nowMs = Date.now()): boolean {
  if (studio.manual_plan) return true;
  return studio.plan_status !== 'preview' && !isAccessLapsed(studio, nowMs);
}

/** O agendamento pelo catálogo está funcionando para a cliente final agora.
 *  Prévia não agenda (decisão provisória — a F11 revê a prévia). */
export function isBookingLive(studio: StudioAccessFields, nowMs = Date.now()): boolean {
  return (
    studioHasFeature(studio, 'booking') &&
    !studio.disabled &&
    !studio.agenda_paused &&
    hasPaidAccess(studio, nowMs)
  );
}
