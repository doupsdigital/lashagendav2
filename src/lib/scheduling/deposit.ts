/** Sinal contra falta (Pro, parte 2 D — docs/plano/PARTE2_PLANO_PRO.md).
 *  Arquivo puro (sem imports) — o `scripts/test-deposit.mjs` roda direto no Node.
 *
 *  Decidido com a dona (2026-12-18): valor fixo em R$; vale nos dois modos de
 *  agendamento (todo agendamento feito pela cliente no catálogo espera o
 *  sinal); o app não confere o Pix nem cancela sozinho — o agendamento fica
 *  "aguardando sinal" até ela tocar "Sinal recebido" ou "Recusar". O prazo é só
 *  um aviso para a cliente. A cliente manda o comprovante pelo WhatsApp. */

/** Prazo mostrado para a cliente, em horas. */
export const DEPOSIT_DEADLINE_OPTIONS = [1, 2, 6, 24] as const;
export const DEFAULT_DEPOSIT_DEADLINE_HOURS = 2;
export const MAX_DEPOSIT_AMOUNT = 5000;
export const MAX_PIX_KEY = 140;

export interface DepositSettings {
  enabled: boolean;
  /** Em reais; null = ainda não definido. */
  amount: number | null;
  pixKey: string;
  deadlineHours: number;
}

/** "30", "30,00", "R$ 30,50", "1.200,00" → número; inválido → NaN; vazio → null. */
export function parseDepositAmount(raw: unknown): number | null {
  if (typeof raw === 'number') return Number.isFinite(raw) ? Math.round(raw * 100) / 100 : NaN;
  if (typeof raw !== 'string') return null;
  let s = raw.replace(/R\$|\s/gi, '');
  if (!s) return null;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return NaN;
  return Math.round(Number(s) * 100) / 100;
}

export type CleanDepositResult = { ok: true; data: DepositSettings } | { ok: false; field: keyof DepositSettings; message: string };

/** Confere o que veio da tela. Desligado, guarda o que tiver de válido (para
 *  ela não perder ao religar) e não exige nada. */
export function cleanDepositSettings(input: Record<string, unknown>): CleanDepositResult {
  const enabled = input.enabled === true;
  const amount = parseDepositAmount(input.amount);
  const pixKey = typeof input.pixKey === 'string' ? input.pixKey.trim().replace(/\s+/g, ' ') : '';
  const hours = input.deadlineHours;
  const deadlineHours = typeof hours === 'number' && Number.isInteger(hours) && hours >= 1 && hours <= 72 ? hours : null;

  if (deadlineHours === null) return { ok: false, field: 'deadlineHours', message: 'Escolha o prazo para o sinal.' };
  if (pixKey.length > MAX_PIX_KEY) return { ok: false, field: 'pixKey', message: 'Chave Pix muito longa.' };
  const amountOk = amount !== null && !Number.isNaN(amount) && amount > 0 && amount <= MAX_DEPOSIT_AMOUNT;
  if (enabled) {
    if (!amountOk) return { ok: false, field: 'amount', message: `Informe o valor do sinal (até R$ 5.000).` };
    if (pixKey.length < 3) return { ok: false, field: 'pixKey', message: 'Informe a chave Pix para a cliente enviar o sinal.' };
  } else if (amount !== null && !amountOk) {
    return { ok: false, field: 'amount', message: `Valor inválido (até R$ 5.000).` };
  }
  return { ok: true, data: { enabled, amount: amountOk ? amount : null, pixKey, deadlineHours } };
}

/** Valor do sinal a pedir num agendamento novo feito pela cliente, ou null
 *  (desligado, incompleto ou sem o Pro). */
export function depositToRequest(settings: DepositSettings, hasPro: boolean): number | null {
  if (!hasPro || !settings.enabled || !settings.amount || settings.amount <= 0 || settings.pixKey.length < 3) return null;
  return settings.amount;
}

/** "R$ 30,00". */
export function depositLabel(amount: number): string {
  const [int, cents] = amount.toFixed(2).split('.');
  return `R$ ${int.replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${cents}`;
}

/** "em até 2 horas", "em até 1 hora", "em até 1 dia". */
export function deadlineLabel(hours: number): string {
  if (hours >= 24 && hours % 24 === 0) return hours === 24 ? 'em até 1 dia' : `em até ${hours / 24} dias`;
  return hours === 1 ? 'em até 1 hora' : `em até ${hours} horas`;
}

/** Mensagem que a cliente manda para a profissional junto com o comprovante. */
export function depositProofMessage(input: { ownerName: string; services: string; dateLabel: string; time: string; amount: number }): string {
  const owner = input.ownerName.trim().split(/\s+/)[0] || '';
  return `Oi${owner ? `, ${owner}` : ''}! Agendei ${input.services} para ${input.dateLabel} às ${input.time} e enviei o sinal de ${depositLabel(input.amount)}. Segue o comprovante:`;
}

/** O agendamento está esperando o sinal? */
export function awaitingDeposit(a: { status: string; deposit_amount?: number | null; deposit_paid_at?: string | null }): boolean {
  return a.status === 'pending' && typeof a.deposit_amount === 'number' && a.deposit_amount > 0 && !a.deposit_paid_at;
}

/** Configuração a partir da linha do estúdio (colunas `deposit_*`). */
export function depositSettingsFromRow(row: {
  deposit_enabled?: boolean | null;
  deposit_amount?: number | string | null;
  deposit_pix_key?: string | null;
  deposit_deadline_hours?: number | null;
}): DepositSettings {
  const amount = row.deposit_amount === null || row.deposit_amount === undefined ? null : Number(row.deposit_amount);
  return {
    enabled: Boolean(row.deposit_enabled),
    amount: amount !== null && Number.isFinite(amount) && amount > 0 ? amount : null,
    pixKey: (row.deposit_pix_key || '').trim(),
    deadlineHours: row.deposit_deadline_hours || DEFAULT_DEPOSIT_DEADLINE_HOURS,
  };
}
