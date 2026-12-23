/** Mensagem de acesso pelo WhatsApp (2026-12-23): reserva do e-mail de acesso,
 *  que pode ser recusado pela caixa da compradora. Arquivo puro (sem
 *  imports): `scripts/test-email-delivery.mjs` roda direto no Node. */

export interface AccessWhatsappInput {
  name: string;
  slug: string;
  shortCode: string;
  /** `https://lashagenda.com` em produção, ou o endereço de teste. */
  origin: string;
  productionDomain: string;
  /** Fim do teste grátis (ISO); sem ele, a mensagem é de assinatura. */
  trialEndsAt?: string | null;
}

export function buildAccessWhatsappMessage(p: AccessWhatsappInput): string {
  const origin = p.origin.replace(/\/+$/, '');
  const official = origin === `https://${p.productionDomain}`;
  const first = p.name.trim().split(/\s+/)[0] || '';
  const firstName = first ? first[0].toUpperCase() + first.slice(1) : '';
  const appUrl = `${origin}/a/${encodeURIComponent(p.shortCode)}`;
  const catalogUrl = official ? `https://${p.slug}.${p.productionDomain}` : `${origin}/c/${p.slug}`;

  const opening = p.trialEndsAt
    ? `Seu teste grátis começou e seu catálogo já está no ar! Você pode usar até ${new Date(p.trialEndsAt).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit' })}.`
    : 'Sua assinatura foi confirmada e seu catálogo já está no ar!';

  return [
    `Oi${firstName ? `, ${firstName}` : ''}! Tudo bem? Aqui é do LashAgenda 💕`,
    '',
    `${opening} Também mandamos o acesso no seu e-mail, mas por aqui fica mais fácil de achar:`,
    '',
    '📱 Seu app (onde você edita tudo e vê sua agenda):',
    appUrl,
    '',
    '✨ Seu catálogo (é esse que você manda para as clientes):',
    catalogUrl,
    '',
    'Qualquer dúvida, é só me chamar aqui! 😊',
  ].join('\n');
}

/** Conversa com a compradora com a mensagem já escrita. */
export function whatsappSendUrl(phone: string, text: string): string {
  return `https://api.whatsapp.com/send?phone=${phone}&text=${encodeURIComponent(text)}`;
}
