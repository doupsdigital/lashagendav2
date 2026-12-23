/** Regras puras da Cakto (sem `server-only`, sem imports): o
 *  `scripts/test-cakto-rules.mjs` roda direto no Node. O webhook usa por
 *  `src/lib/cakto.ts`.
 *
 *  Produtos (parte 2, P3 — docs/plano/PARTE2_PLANO_PRO.md):
 *  - `mensal` / `anual`: o plano básico.
 *  - `pro_mensal`: o LashAgenda Pro (só mensal). O Pro inclui o básico. */

export type CaktoPlan = 'mensal' | 'anual';
export type CaktoProductKey = CaktoPlan | 'pro_mensal';

/** Folga depois do vencimento antes de tirar o acesso (mesma de
 *  `ACCESS_GRACE_MS` em `studio-access.ts`). Nunca gravada nas datas. */
export const CAKTO_GRACE_MS = 3 * 24 * 60 * 60 * 1000;

const PRODUCT_KEYS = new Set<string>(['mensal', 'anual', 'pro_mensal']);

/** `CAKTO_PRODUCT_MAP` = "id:mensal,id:anual,id:pro_mensal". Chave
 *  desconhecida é ignorada (nunca libera nada por engano). */
export function parseCaktoProductMap(raw: string | null | undefined): Record<string, CaktoProductKey> {
  const map: Record<string, CaktoProductKey> = {};
  for (const part of (raw || '').split(',')) {
    const [id, key] = part.split(':').map((s) => s.trim());
    if (id && key && PRODUCT_KEYS.has(key)) map[id] = key as CaktoProductKey;
  }
  return map;
}

/** Primeiro id do produto (id, short_id…) que está no mapa. */
export function resolveCaktoProductKey(map: Record<string, CaktoProductKey>, ids: string[]): CaktoProductKey | null {
  for (const id of ids) {
    if (map[id]) return map[id];
  }
  return null;
}

/** Nova data depois de um pagamento aprovado — soma a partir do que for
 *  maior (hoje ou o vencimento atual): pagar adiantado não perde dias. */
export function computePaidUntil(plan: CaktoPlan, currentPaidUntil: string | null, nowMs = Date.now()): string {
  const current = currentPaidUntil ? new Date(currentPaidUntil).getTime() : 0;
  const base = new Date(Math.max(nowMs, Number.isFinite(current) ? current : 0));
  if (plan === 'anual') {
    base.setFullYear(base.getFullYear() + 1);
  } else {
    base.setMonth(base.getMonth() + 1);
  }
  return base.toISOString();
}

function timeOf(iso: string | null | undefined): number {
  if (!iso) return 0;
  const t = new Date(iso).getTime();
  return Number.isFinite(t) ? t : 0;
}

/** Pro PAGO (pela Cakto) valendo agora, com a folga. O "Pro à mão" do admin
 *  não conta aqui: o webhook só cuida do que foi pago. */
export function hasPaidPro(studio: { pro_until: string | null }, nowMs = Date.now()): boolean {
  const t = timeOf(studio.pro_until);
  return t > 0 && t + CAKTO_GRACE_MS >= nowMs;
}

/** Compra ou renovação do Pro aprovada: +1 mês no Pro, e o acesso básico
 *  (`paid_until`) vai no mínimo até a mesma data (o Pro inclui o básico —
 *  quem cancelar o básico mensal não perde nada). Direto do teste grátis, os
 *  dias que faltam somam ao Pro, como no Mensal e no Anual. */
export function proApprovedDates(
  studio: { pro_until: string | null; paid_until: string | null; plan_status?: string },
  nowMs = Date.now()
): { pro_until: string; paid_until: string } {
  const trialEnd = studio.plan_status === 'trial' ? studio.paid_until : null;
  const from = timeOf(trialEnd) > timeOf(studio.pro_until) ? trialEnd : studio.pro_until;
  const proUntil = computePaidUntil('mensal', from, nowMs);
  const paidUntil = timeOf(studio.paid_until) > timeOf(proUntil) ? (studio.paid_until as string) : proUntil;
  return { pro_until: proUntil, paid_until: paidUntil };
}

/** Data que corta o acesso na hora: já antes da folga. */
export function revokedUntil(nowMs = Date.now()): string {
  return new Date(nowMs - CAKTO_GRACE_MS - 60_000).toISOString();
}

/** Reembolso/chargeback do plano BÁSICO: corta o acesso — a não ser que ela
 *  tenha o Pro pago valendo (aí o acesso fica até o fim do Pro). */
export function basicRevokePaidUntil(studio: { pro_until: string | null }, nowMs = Date.now()): string {
  return hasPaidPro(studio, nowMs) ? (studio.pro_until as string) : revokedUntil(nowMs);
}
