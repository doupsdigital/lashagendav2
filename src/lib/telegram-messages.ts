/** Textos dos avisos do Telegram para a dona do produto (F12.4). Arquivo puro
 *  (sem imports): `scripts/test-telegram-messages.mjs` roda direto no Node.
 *
 *  Regra: curtos e sem dado de saúde nenhum (nem do estúdio, nem de cliente).
 *  Só nome, plano, link e o que aconteceu. */

const DOMAIN = 'lashagenda.com';

/** Marca o que não é produção, para não confundir teste com venda de verdade.
 *  `vercelEnv`: VERCEL_ENV ('production' | 'preview' | 'development' | vazio no local). */
export function envTag(vercelEnv: string | undefined): string {
  return vercelEnv === 'production' ? '' : '🧪 [teste] ';
}

export function brDateTime(at: Date | string | number): string {
  return new Date(at).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' });
}

function brDate(at: string | null): string {
  return at ? new Date(at).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' }) : '-';
}

const studioLine = (name: string | null, slug: string) => `👤 ${name || 'Sem nome'}\n🔗 https://${slug}.${DOMAIN}`;

/** Nova prévia — resumido: nome e link, nada da lead além disso. */
export function previewCreatedMessage(input: { name: string; slug: string }): string {
  return `✨ Nova prévia: ${input.name}\n🔗 https://${input.slug}.${DOMAIN}`;
}

/** Começou o teste grátis (2026-12-23). */
export function trialStartedMessage(input: { name: string | null; slug: string; endsAt: string; emailNote: string; at: Date }): string {
  return [
    '🧪 Começou o teste grátis',
    '',
    studioLine(input.name, input.slug),
    `📅 Teste até ${brDate(input.endsAt)}`,
    `🕒 ${brDateTime(input.at)}`,
    `📧 ${input.emailNote}`,
  ].join('\n');
}

export function saleMessage(input: {
  plan: 'mensal' | 'anual';
  priceLabel: string;
  buyerName: string;
  slug: string;
  withoutPreview: boolean;
  /** "veio do teste, dia 3"; vazio se ela não testou. */
  trialNote?: string;
  emailNote: string;
  at: Date;
}): string {
  const lines = [
    `💳 Nova assinatura — ${input.plan === 'anual' ? 'Anual' : 'Mensal'} ${input.priceLabel}`,
    input.withoutPreview ? '⚠️ Sem prévia: catálogo criado pelo nome da compra, conferir.' : null,
    '',
    studioLine(input.buyerName, input.slug),
    input.trialNote ? `🧪 ${input.trialNote}` : null,
    `🕒 ${brDateTime(input.at)}`,
    input.emailNote ? `📧 ${input.emailNote}` : null,
  ];
  return lines.filter((l) => l !== null).join('\n');
}

/** E-mail que não chegou, avisado pelo Resend (2026-12-23). */
export function emailProblemMessage(input: {
  problem: 'bounced' | 'delayed' | 'failed' | 'suppressed';
  subject: string | null;
  name: string | null;
  slug: string | null;
  /** E-mail para onde foi (para conferir se ela digitou errado). */
  to?: string | null;
  /** Motivo em português (`emailProblemReason`). */
  reason?: string | null;
  at: Date;
}): string {
  const title = {
    bounced: '📭 E-mail recusado: não chegou',
    delayed: '⏳ E-mail atrasado: ainda não chegou',
    failed: '📭 E-mail falhou: não saiu',
    suppressed: '📭 E-mail bloqueado: não saiu',
  }[input.problem];
  return [
    title,
    '',
    input.slug ? studioLine(input.name, input.slug) : '👤 Estúdio não identificado: conferir no painel do Resend',
    input.to ? `📧 ${input.to}` : null,
    input.reason ? `❓ Motivo: ${input.reason}` : null,
    input.subject ? `✉️ ${input.subject}` : null,
    input.problem === 'delayed' ? null : '🚫 Não mandamos mais e-mail para esse endereço',
    `🕒 ${brDateTime(input.at)}`,
  ]
    .filter((l) => l !== null)
    .join('\n');
}

export function canceledMessage(input: { name: string | null; slug: string; paidUntil: string | null }): string {
  return `🔕 Assinatura cancelada\n\n${studioLine(input.name, input.slug)}\n📅 Acesso até ${brDate(input.paidUntil)}`;
}

export function renewalRefusedMessage(input: { name: string | null; slug: string; paidUntil: string | null }): string {
  return `⏳ Renovação recusada (mensal)\n\n${studioLine(input.name, input.slug)}\n📅 Acesso até ${brDate(input.paidUntil)} + folga`;
}

export function revokedMessage(input: { kind: 'refund' | 'chargeback'; name: string | null; slug: string; at: Date }): string {
  return `⚠️ ${input.kind === 'refund' ? 'Reembolso' : 'Chargeback'} — acesso cortado\n\n${studioLine(input.name, input.slug)}\n🕒 ${brDateTime(input.at)}`;
}

// ---- LashAgenda Pro (parte 2, P3) ----

/** Venda do Pro. A Cakto não troca de plano sozinha: se ela tinha o básico
 *  mensal, a assinatura básica continua cobrando até alguém cancelar. */
export function proSaleMessage(input: {
  priceLabel: string;
  name: string | null;
  slug: string;
  /** Plano básico que ela tinha antes (`cakto_plan`), se tinha. */
  basicPlan: 'mensal' | 'anual' | null;
  basicPaidUntil: string | null;
  trialNote?: string;
  at: Date;
}): string {
  const basicNote =
    input.basicPlan === 'mensal'
      ? '👉 Ela tinha o Mensal: cancele a assinatura básica dela na Cakto (senão ela paga os dois).'
      : input.basicPlan === 'anual'
        ? `ℹ️ Ela tem o Anual pago até ${brDate(input.basicPaidUntil)}. Combinar com ela se quer reembolso proporcional.`
        : null;
  return [`👑 Nova assinatura Pro — ${input.priceLabel}/mês`, '', studioLine(input.name, input.slug), input.trialNote ? `🧪 ${input.trialNote}` : null, `🕒 ${brDateTime(input.at)}`, basicNote]
    .filter((l) => l !== null)
    .join('\n');
}

export function proCanceledMessage(input: { name: string | null; slug: string; proUntil: string | null }): string {
  return `🔕 Pro cancelado\n\n${studioLine(input.name, input.slug)}\n📅 Pro até ${brDate(input.proUntil)}`;
}

export function proRenewalRefusedMessage(input: { name: string | null; slug: string; proUntil: string | null }): string {
  return `⏳ Renovação do Pro recusada\n\n${studioLine(input.name, input.slug)}\n📅 Pro até ${brDate(input.proUntil)} + folga`;
}

/** Reembolso do Pro corta só o Pro. O acesso básico fica até `paid_until`
 *  (a compra do Pro tinha estendido ele) — conferir à mão. */
export function proRevokedMessage(input: {
  kind: 'refund' | 'chargeback';
  name: string | null;
  slug: string;
  paidUntil: string | null;
  at: Date;
}): string {
  return [
    `⚠️ ${input.kind === 'refund' ? 'Reembolso' : 'Chargeback'} do Pro — Pro cortado`,
    '',
    studioLine(input.name, input.slug),
    `🕒 ${brDateTime(input.at)}`,
    `👉 O básico continua até ${brDate(input.paidUntil)}. Se ela não paga mais o básico, ajustar à mão.`,
  ].join('\n');
}

/** Evento do plano básico enquanto ela tem o Pro pago: o acesso não muda (o
 *  Pro inclui o básico) — o aviso é só para conferência. */
export function basicEventWithProMessage(input: {
  what: 'canceled' | 'refused' | 'refund' | 'chargeback';
  name: string | null;
  slug: string;
  proUntil: string | null;
}): string {
  const label = { canceled: 'cancelado', refused: 'com renovação recusada', refund: 'reembolsado', chargeback: 'com chargeback' }[input.what];
  return `ℹ️ Plano básico ${label} — ela segue no Pro\n\n${studioLine(input.name, input.slug)}\n📅 Pro até ${brDate(input.proUntil)}`;
}

/** Erro ao processar um aviso da Cakto: a Cakto não reenvia, então precisa de
 *  olho humano. `detail` vem da mensagem gravada em `cakto_events`. */
export function webhookErrorMessage(input: { event: string | null; detail: string; slug?: string | null; at: Date }): string {
  const detail = input.detail.length > 300 ? `${input.detail.slice(0, 300)}…` : input.detail;
  return [
    `🚨 Erro no aviso da Cakto (${input.event || 'sem evento'})`,
    '',
    detail,
    input.slug ? `🔗 https://${input.slug}.${DOMAIN}` : null,
    `🕒 ${brDateTime(input.at)}`,
    `👉 Conferir em https://${DOMAIN}/admin/cakto`,
  ]
    .filter((l) => l !== null)
    .join('\n');
}

/** Aviso com segredo errado: alguém (ou a Cakto mal configurada) chamando o
 *  webhook. Mandado no máximo 1 vez por hora. */
export function webhookRejectedMessage(at: Date): string {
  return `🛑 Aviso da Cakto recusado (segredo errado)\n\nSe foi você mexendo na Cakto, confira o segredo do webhook. Se não, alguém está chamando o endereço.\n🕒 ${brDateTime(at)}\n👉 https://${DOMAIN}/admin/cakto`;
}

// ---- Termômetro do teste grátis (2026-12-29) ----

export interface ThermoLine {
  slug: string;
  level: 'quente' | 'morna' | 'fria';
  signals: string[];
  hasPassword: boolean;
  /** Fim do teste (ISO). */
  endsAt: string;
}

export interface ThermoEnded {
  slug: string;
  level: 'quente' | 'morna' | 'fria';
  paid: boolean;
}

const THERMO_ICON = { quente: '🔥', morna: '🙂', fria: '🧊' } as const;
const shortDate = (at: string) =>
  new Date(at).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit' });

/** Resumo diário: quantas em teste por cor, quem é quem, quem termina amanhã
 *  e as frias sem senha (para mandar o acesso pelo WhatsApp). `ended` são as
 *  que terminaram nos últimos dias, com a cor que tinham e se pagaram — é o
 *  que mostra se o termômetro acerta. */
export function trialThermometerMessage(input: { at: Date; live: ThermoLine[]; ended: ThermoEnded[]; nowMs?: number }): string {
  const now = input.nowMs ?? input.at.getTime();
  const by = (level: ThermoLine['level']) => input.live.filter((l) => l.level === level);
  const hot = by('quente');
  const warm = by('morna');
  const cold = by('fria');
  const line = (l: ThermoLine) => `• ${l.slug}${l.signals.length ? ` — ${l.signals.join(', ')}` : ''} (até ${shortDate(l.endsAt)})`;
  const section = (title: string, list: ThermoLine[], max = 15) =>
    list.length
      ? [title, ...list.slice(0, max).map(line), ...(list.length > max ? [`… e mais ${list.length - max}`] : []), '']
      : [];

  const tomorrow = input.live.filter((l) => {
    const left = new Date(l.endsAt).getTime() - now;
    return left > 0 && left <= 36 * 60 * 60 * 1000;
  });
  const coldNoPassword = cold.filter((l) => !l.hasPassword);

  return [
    `🌡️ Termômetro do teste grátis — ${shortDate(input.at.toISOString())}`,
    '',
    input.live.length
      ? `${input.live.length} em teste: 🔥 ${hot.length} quentes · 🙂 ${warm.length} mornas · 🧊 ${cold.length} frias`
      : 'Ninguém em teste agora.',
    '',
    ...section('🔥 Quentes (devem assinar)', hot),
    ...section('🙂 Mornas (mexeram, mas não voltaram)', warm),
    ...section('🧊 Frias (só abriram)', cold),
    ...(tomorrow.length ? [`⏰ Terminam até amanhã: ${tomorrow.map((l) => `${l.slug} ${THERMO_ICON[l.level]}`).join(', ')}`, ''] : []),
    ...(coldNoPassword.length ? [`💬 Frias sem senha (mandar o acesso no WhatsApp): ${coldNoPassword.map((l) => l.slug).join(', ')}`, ''] : []),
    ...(input.ended.length
      ? [
          '📊 Terminaram nos últimos 3 dias:',
          ...input.ended.map((e) => `• ${e.slug} ${THERMO_ICON[e.level]} → ${e.paid ? '✅ assinou' : '❌ não assinou'}`),
        ]
      : []),
  ]
    .join('\n')
    .trim();
}
