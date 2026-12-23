/** Regras do teste grátis (2026-12-23). Arquivo puro (sem imports): o
 *  `scripts/test-trial-rules.mjs` roda direto no Node.
 *
 *  O teste é o estúdio com `plan_status = 'trial'`; `paid_until` é o fim. Quem
 *  paga antes do fim não perde os dias (`computePaidUntil` soma a partir dele). */
export const TRIAL_DAYS = 7;
/** Fotos que cabem no teste (o plano pago não tem esse limite). */
export const TRIAL_MAX_PHOTOS = 40;

const DAY_MS = 24 * 60 * 60 * 1000;

export function trialEndsAt(nowMs = Date.now()): string {
  return new Date(nowMs + TRIAL_DAYS * DAY_MS).toISOString();
}

/** Dias que faltam, arredondando para cima (começa em 7; 0 = acabou). */
export function trialDaysLeft(endsAt: string | null | undefined, nowMs = Date.now()): number {
  const t = endsAt ? new Date(endsAt).getTime() : NaN;
  return Number.isFinite(t) ? Math.max(0, Math.ceil((t - nowMs) / DAY_MS)) : 0;
}

export function trialDaysLeftLabel(daysLeft: number): string {
  if (daysLeft <= 0) return 'acabou';
  return daysLeft === 1 ? 'último dia' : `faltam ${daysLeft} dias`;
}

/** "veio do teste, dia 3" no aviso de venda; vazio se ela nunca testou. */
export function trialSaleNote(startedAt: string | null | undefined, nowMs = Date.now()): string {
  const t = startedAt ? new Date(startedAt).getTime() : NaN;
  if (!Number.isFinite(t)) return '';
  const day = Math.floor((nowMs - t) / DAY_MS) + 1;
  return day <= TRIAL_DAYS ? `veio do teste, dia ${day}` : 'veio do teste, depois que ele acabou';
}

/** Celular brasileiro como `55DDD9XXXXXXXX`, ou null. Fixo não serve: é por
 *  ele que falamos com ela no WhatsApp. */
export function cleanTrialPhone(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  let digits = raw.replace(/\D/g, '');
  if (digits.length === 13 && digits.startsWith('55')) digits = digits.slice(2);
  return /^[1-9][1-9]9\d{8}$/.test(digits) ? `55${digits}` : null;
}
