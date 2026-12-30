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
  /** Qual mensagem (2026-12-30): `access` = entrega do acesso (padrão);
   *  `help` = acompanhamento de quem já mexeu no catálogo; `followup` = quem
   *  começou o teste e não mexeu. As duas últimas só valem no teste. */
  kind?: AccessMessageKind;
}

export type AccessMessageKind = 'access' | 'help' | 'followup';

export function buildAccessWhatsappMessage(p: AccessWhatsappInput): string {
  const origin = p.origin.replace(/\/+$/, '');
  const official = origin === `https://${p.productionDomain}`;
  const first = p.name.trim().split(/\s+/)[0] || '';
  const firstName = first ? first[0].toUpperCase() + first.slice(1) : '';
  const appUrl = `${origin}/a/${encodeURIComponent(p.shortCode)}`;
  const catalogUrl = official ? `https://${p.slug}.${p.productionDomain}` : `${origin}/c/${p.slug}`;

  const until = p.trialEndsAt
    ? new Date(p.trialEndsAt).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit' })
    : '';
  const hello = `Oi${firstName ? `, ${firstName}` : ''}! Tudo bem? 😊`;

  if (p.trialEndsAt && p.kind === 'help') {
    return [
      hello,
      '',
      'Aqui é do LashAgenda 💕 Vi que você já começou a montar seu catálogo, que bom! 👏',
      '',
      'Vou deixar seus links aqui pra ficar fácil de achar:',
      '',
      '📱 Seu app (onde você edita tudo e vê sua agenda):',
      appUrl,
      '',
      '✨ Seu catálogo (é esse que você manda pras clientes):',
      catalogUrl,
      '',
      `Seu teste vai até ${until}. Se precisar de ajuda com qualquer coisa (serviços, fotos, horários ou como mandar o link pras clientes), é só me chamar aqui que eu te ajudo! 🙌`,
    ].join('\n');
  }

  if (p.trialEndsAt && p.kind === 'followup') {
    return [
      hello,
      '',
      'Aqui é do LashAgenda 💕 Você começou o teste grátis do seu catálogo e passei pra saber: conseguiu dar uma olhada? Ficou alguma dúvida ou teve alguma dificuldade?',
      '',
      'Se quiser, eu te ajudo a deixar ele pronto pra mandar pras suas clientes. Leva só uns minutinhos!',
      '',
      '📱 Seu app (onde você edita tudo):',
      appUrl,
      '',
      '✨ Seu catálogo:',
      catalogUrl,
      '',
      `Seu teste vai até ${until} 😉`,
    ].join('\n');
  }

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
