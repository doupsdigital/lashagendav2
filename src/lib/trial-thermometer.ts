/** Termômetro do teste grátis (2026-12-29): quem está usando o app de verdade
 *  e tende a assinar no fim dos 7 dias. Arquivo puro (sem imports):
 *  `scripts/test-trial-thermometer.mjs` roda direto no Node.
 *
 *  Conta só o que ela fez DEPOIS de começar o teste (a prévia não vale: lá
 *  ela edita serviços antes de decidir). Ajustar os pesos comparando com
 *  quem pagou de fato (o resumo mostra a cor de quem terminou). */

export type ThermoLevel = 'quente' | 'morna' | 'fria';

export interface ThermoInput {
  /** Início do teste (ISO). */
  startedAt: string;
  /** Dias (AAAA-MM-DD, São Paulo) em que ela abriu o app. */
  visitDays: string[];
  hasPassword: boolean;
  coverChanged: boolean;
  photoChanged: boolean;
  /** Adicionou ou mudou serviço depois do início (só apagar não conta). */
  servicesEdited: boolean;
  hoursSaved: boolean;
  shared: boolean;
  /** Agendamentos feitos pelas clientes dela no catálogo. */
  catalogBookings: number;
  /** Clientes e agendamentos que ela mesma lançou no app. */
  ownRecords: number;
}

export interface ThermoResult {
  level: ThermoLevel;
  score: number;
  /** Dias diferentes do primeiro em que ela voltou ao app. */
  returnDays: number;
  /** O que ela fez, em palavras curtas, na ordem de peso. */
  signals: string[];
}

export function spDayOf(at: string | Date): string {
  return new Date(at).toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
}

export function trialThermometer(t: ThermoInput): ThermoResult {
  const startDay = spDayOf(t.startedAt);
  const returnDays = new Set(t.visitDays.filter((d) => d > startDay)).size;

  const signals: string[] = [];
  let score = 0;
  const add = (ok: boolean, points: number, label: string) => {
    if (!ok) return;
    score += points;
    signals.push(label);
  };

  add(t.catalogBookings > 0, 5, t.catalogBookings === 1 ? '1 agendamento pelo catálogo' : `${t.catalogBookings} agendamentos pelo catálogo`);
  add(t.servicesEdited, 2, 'serviços');
  add(t.coverChanged, 2, 'capa');
  add(t.ownRecords > 0, 2, 'lançou clientes/agenda');
  add(t.photoChanged, 1, 'foto');
  add(t.hoursSaved, 1, 'horários');
  add(t.shared, 1, 'compartilhou o link');
  add(t.hasPassword, 1, 'criou senha');
  add(returnDays > 0, Math.min(returnDays, 3), returnDays === 1 ? 'voltou 1 dia' : `voltou ${returnDays} dias`);

  // Pesos de 2026-12-30, conferidos com a lista que a dona fez abrindo os
  // catálogos um a um: quem assina é quem MEXE no catálogo (serviços, capa,
  // foto) ou já usa a agenda. Voltar ao app, criar senha, compartilhar e
  // salvar horários sem ter mexido no catálogo não bastam (ex.: voltou e só
  // apagou serviços = fria).
  const usedCatalog = t.servicesEdited || t.coverChanged || t.photoChanged || t.ownRecords > 0 || t.catalogBookings > 0;
  const level: ThermoLevel = t.catalogBookings > 0 || (usedCatalog && score >= 5) ? 'quente' : usedCatalog ? 'morna' : 'fria';
  return { level, score, returnDays, signals };
}

export const THERMO_EMOJI: Record<ThermoLevel, string> = { quente: '🔥', morna: '🙂', fria: '🧊' };
