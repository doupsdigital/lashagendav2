/** Cartão fidelidade (Pro, parte 2 H — docs/plano/PARTE2_PLANO_PRO.md, seção 13).
 *  Arquivo puro (sem imports) — o `scripts/test-loyalty.mjs` roda direto no Node.
 *
 *  Decidido com a dona (2026-12-18):
 *  - "A cada N atendimentos, a cliente ganha [texto livre]". O app conta sozinho.
 *  - Só contam atendimentos **concluídos** que tenham algum dos **serviços que a
 *    profissional marcou** (1 selo por atendimento, mesmo com 2 serviços).
 *  - Só contam atendimentos a partir do dia em que ela **ligou** o cartão
 *    (`loyalty_started_at`, gravado na primeira vez e nunca mais mexido).
 *  - "Prêmio usado" soma N em `clients.loyalty_used`: o que passou de N continua
 *    valendo para o próximo cartão.
 *  - A cliente vê o cartão na página do agendamento dela. */

export const LOYALTY_GOAL_MIN = 3;
export const LOYALTY_GOAL_MAX = 30;
export const DEFAULT_LOYALTY_GOAL = 10;
export const MAX_LOYALTY_REWARD = 60;

export interface LoyaltySettings {
  enabled: boolean;
  goal: number;
  /** O prêmio, em texto livre ("uma manutenção grátis"). */
  reward: string;
  serviceIds: string[];
  /** Quando ligou pela primeira vez (ISO); null = nunca ligou. */
  startedAt: string | null;
}

export interface LoyaltyCard {
  /** Selos no cartão atual (pode passar da meta se ela ainda não usou o prêmio). */
  stamps: number;
  goal: number;
  /** Quantos faltam para o prêmio (0 quando completou). */
  remaining: number;
  /** Completou: tem prêmio para usar. */
  ready: boolean;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type CleanLoyaltyResult =
  | { ok: true; data: Omit<LoyaltySettings, 'startedAt'> }
  | { ok: false; field: 'goal' | 'reward' | 'serviceIds'; message: string };

/** Confere o que veio da tela. `validServiceIds` = serviços do estúdio (os de
 *  fora são ignorados). Desligado, guarda o que tiver e não exige nada. */
export function cleanLoyaltySettings(input: Record<string, unknown>, validServiceIds: string[]): CleanLoyaltyResult {
  const enabled = input.enabled === true;
  const goal = input.goal;
  if (typeof goal !== 'number' || !Number.isInteger(goal) || goal < LOYALTY_GOAL_MIN || goal > LOYALTY_GOAL_MAX) {
    return { ok: false, field: 'goal', message: `Escolha de ${LOYALTY_GOAL_MIN} a ${LOYALTY_GOAL_MAX} atendimentos.` };
  }
  const reward = typeof input.reward === 'string' ? input.reward.trim().replace(/\s+/g, ' ') : '';
  if (reward.length > MAX_LOYALTY_REWARD) return { ok: false, field: 'reward', message: `O prêmio pode ter até ${MAX_LOYALTY_REWARD} letras.` };
  const valid = new Set(validServiceIds);
  const raw = Array.isArray(input.serviceIds) ? input.serviceIds : [];
  const serviceIds = [...new Set(raw.filter((id): id is string => typeof id === 'string' && UUID_RE.test(id) && valid.has(id)))];
  if (enabled) {
    if (reward.length < 2) return { ok: false, field: 'reward', message: 'Escreva o que a cliente ganha.' };
    if (serviceIds.length === 0) return { ok: false, field: 'serviceIds', message: 'Marque pelo menos um serviço que conta selo.' };
  }
  return { ok: true, data: { enabled, goal, reward, serviceIds } };
}

/** A data de início só é gravada na primeira vez que liga, e vale desde o
 *  começo daquele dia (meia-noite em São Paulo, UTC-3): os atendimentos da manhã
 *  concluídos depois de ligar também contam. */
export function nextLoyaltyStartedAt(previous: string | null, enabled: boolean, nowIso: string): string | null {
  if (previous) return previous;
  if (!enabled) return null;
  const day = new Date(new Date(nowIso).getTime() - 3 * 60 * 60 * 1000).toISOString().slice(0, 10);
  return `${day}T03:00:00.000Z`;
}

/** O cartão está valendo (ligado, completo e com o Pro)? */
export function loyaltyActive(settings: LoyaltySettings, hasPro: boolean): boolean {
  return hasPro && settings.enabled && settings.reward.length >= 2 && settings.serviceIds.length > 0 && Boolean(settings.startedAt);
}

/** Este atendimento conta selo? Concluído, depois do início e com algum serviço marcado. */
export function countsForLoyalty(
  appointment: { status: string; starts_at: string; serviceIds: (string | null)[] },
  settings: Pick<LoyaltySettings, 'serviceIds' | 'startedAt'>
): boolean {
  if (appointment.status !== 'completed' || !settings.startedAt) return false;
  const t = new Date(appointment.starts_at).getTime();
  const start = new Date(settings.startedAt).getTime();
  if (!Number.isFinite(t) || !Number.isFinite(start) || t < start) return false;
  const marked = new Set(settings.serviceIds);
  return appointment.serviceIds.some((id) => id !== null && marked.has(id));
}

/** Cartão a partir dos atendimentos que contaram e dos selos já trocados. */
export function loyaltyCard(counted: number, used: number, goal: number): LoyaltyCard {
  const stamps = Math.max(0, counted - Math.max(0, used));
  return { stamps, goal, remaining: Math.max(0, goal - stamps), ready: stamps >= goal };
}

/** "falta 1" / "faltam 4". */
export function remainingLabel(remaining: number): string {
  return remaining === 1 ? 'falta 1' : `faltam ${remaining}`;
}

/** Texto do cartão para a cliente (página do agendamento dela). */
export function loyaltyClientText(card: LoyaltyCard, reward: string): string {
  if (card.ready) return `Você completou o cartão e ganhou: ${reward}! É só usar no seu próximo atendimento.`;
  const n = card.remaining;
  return `Falta${n === 1 ? '' : 'm'} ${n} ${n === 1 ? 'atendimento' : 'atendimentos'} para você ganhar: ${reward}.`;
}

/** Configuração a partir da linha do estúdio (colunas `loyalty_*`). */
export function loyaltySettingsFromRow(row: {
  loyalty_enabled?: boolean | null;
  loyalty_goal?: number | null;
  loyalty_reward?: string | null;
  loyalty_service_ids?: string[] | null;
  loyalty_started_at?: string | null;
}): LoyaltySettings {
  const goal = row.loyalty_goal;
  return {
    enabled: Boolean(row.loyalty_enabled),
    goal: typeof goal === 'number' && goal >= LOYALTY_GOAL_MIN && goal <= LOYALTY_GOAL_MAX ? goal : DEFAULT_LOYALTY_GOAL,
    reward: (row.loyalty_reward || '').trim(),
    serviceIds: Array.isArray(row.loyalty_service_ids) ? row.loyalty_service_ids.filter((id) => typeof id === 'string') : [],
    startedAt: row.loyalty_started_at || null,
  };
}
