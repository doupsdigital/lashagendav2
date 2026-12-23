import type { ForYouProduct } from './for-you-products';

/** Quando o cartão "Para você" aparece no Início e com qual produto
 *  (2026-12-23). Só tipos importados: `scripts/test-for-you.mjs` roda no Node.
 *
 *  Regras da dona: nada invasivo, só para quem já está envolvida, e a
 *  assinatura vem primeiro (some nos 2 últimos dias do teste grátis). */
export type ForYouKey = ForYouProduct['key'];

const DAY_MS = 24 * 60 * 60 * 1000;
/** Assinou e não terminou os primeiros passos: espera este tempo. */
export const FOR_YOU_WAIT_DAYS = 3;
/** Nos últimos dias do teste, só a assinatura pede atenção. */
export const FOR_YOU_TRIAL_QUIET_DAYS = 2;
/** Fechou ou foi conhecer: descansa este tempo e volta com outro produto. */
export const FOR_YOU_REST_DAYS = 14;

/** Produtos na ordem de oferta; vazio = não mostrar. */
export function forYouOrder(
  s: { hasAccess: boolean; stepsDone: boolean; hasBookings: boolean; trialEndsAt: string | null; since: string },
  nowMs = Date.now()
): ForYouKey[] {
  if (!s.hasAccess) return [];
  if (s.trialEndsAt !== null) {
    if (!s.stepsDone) return [];
    if (new Date(s.trialEndsAt).getTime() - nowMs <= FOR_YOU_TRIAL_QUIET_DAYS * DAY_MS) return [];
  } else if (!s.stepsDone && !(nowMs - new Date(s.since).getTime() >= FOR_YOU_WAIT_DAYS * DAY_MS)) {
    return [];
  }
  return s.hasBookings ? ['lashbox', 'agenda-lotada', 'manual-lash'] : ['agenda-lotada', 'lashbox', 'manual-lash'];
}

/** O que o aparelho lembra: quando ela dispensou e quais já viu. */
export interface ForYouMemory {
  at: number;
  seen: ForYouKey[];
}

export function parseForYouMemory(raw: string | null): ForYouMemory {
  try {
    const m = JSON.parse(raw ?? '');
    if (typeof m?.at === 'number' && Array.isArray(m.seen)) return { at: m.at, seen: m.seen };
  } catch {
    // nada gravado ainda, ou gravado errado: começa do zero.
  }
  return { at: 0, seen: [] };
}

/** Produto de agora, ou null enquanto descansa. Viu todos: recomeça. */
export function nextForYou(order: ForYouKey[], memory: ForYouMemory, nowMs = Date.now()): ForYouKey | null {
  if (order.length === 0 || nowMs - memory.at < FOR_YOU_REST_DAYS * DAY_MS) return null;
  return order.find((k) => !memory.seen.includes(k)) ?? order[0];
}

export function rememberForYou(order: ForYouKey[], memory: ForYouMemory, key: ForYouKey, nowMs = Date.now()): ForYouMemory {
  const all = order.every((k) => memory.seen.includes(k));
  return { at: nowMs, seen: [...new Set([...(all ? [] : memory.seen), key])] };
}
