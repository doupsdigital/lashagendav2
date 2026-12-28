/** E-mail de acesso do LashAgenda (F11.4) — montagem do conteúdo. Arquivo
 *  puro (sem imports): o `scripts/test-access-email.mjs` roda direto no Node.
 *  O envio fica em `email.ts`.
 *
 *  Vai na primeira ativação pela Cakto. É o caminho de reserva para quem pagou
 *  em outro aparelho (sem o cookie da prévia, a `/ativando` não loga sozinha).
 *  Cores da paleta aprovada (protótipo do Início, F1.4). */

export interface AccessEmailInput {
  name: string;
  slug: string;
  shortCode: string;
  /** Onde o app está no ar: `https://lashagenda.com` em produção, ou o
   *  endereço da Vercel no ambiente de teste. */
  origin: string;
  /** Domínio dos subdomínios do catálogo (`lashagenda.com`). Só vale quando
   *  `origin` é o domínio oficial; fora dele o catálogo é `<origin>/c/<slug>`. */
  productionDomain: string;
  supportWhatsapp: string;
  /** Fim do teste grátis (ISO): muda o texto de "pagamento" para "teste". */
  trialEndsAt?: string;
}

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
}

const C = { bg: '#F7F3EE', card: '#FFFFFF', line: '#EADFD8', ink: '#2C1810', soft: '#7A6A62', faint: '#B0A097', r100: '#FAE8E8', r200: '#F5CECE', r600: '#A85560', r800: '#7A2E38' };

/** Os mesmos passos do checklist "Primeiros passos" do app (F11.5). */
export const ACCESS_EMAIL_STEPS = [
  'Confirme o WhatsApp onde suas clientes vão te chamar.',
  'Troque os serviços e preços de exemplo pelos seus.',
  'Coloque os dias e horários em que você atende.',
  'Crie seu acesso com Google ou senha, para entrar sem precisar deste e-mail.',
  'Compartilhe o link do seu catálogo na bio do Instagram.',
];

export function buildAccessEmailContent(p: AccessEmailInput) {
  const origin = p.origin.replace(/\/+$/, '');
  const official = origin === `https://${p.productionDomain}`;
  const firstName = p.name.trim().split(/\s+/)[0] || 'Lash';
  const appUrl = `${origin}/a/${encodeURIComponent(p.shortCode)}`;
  const catalogUrl = official ? `https://${p.slug}.${p.productionDomain}` : `${origin}/c/${p.slug}`;
  const catalogLabel = official ? `${p.slug}.${p.productionDomain}` : catalogUrl.replace(/^https?:\/\//, '');
  const whatsUrl = `https://wa.me/${p.supportWhatsapp}?text=${encodeURIComponent(`Oi! ${p.trialEndsAt ? 'Estou testando' : 'Comprei'} o LashAgenda (${p.slug}) e preciso de ajuda pra entrar.`)}`;
  const n = escapeHtml(firstName);

  const trialEnd = p.trialEndsAt
    ? new Date(p.trialEndsAt).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit' })
    : '';
  const headline = trialEnd ? 'Seu teste grátis começou' : 'Pagamento confirmado';
  const status = trialEnd ? `Use à vontade até ${trialEnd}.` : 'Seu LashAgenda está ativo.';
  const trialNote = trialEnd
    ? 'Sem cartão e sem cobrança automática. Gostou antes do fim? No app, toque em "Gostei, quero ativar": os dias que sobrarem são somados ao plano e você garante o preço de lançamento.'
    : '';

  const subject = trialEnd
    ? `${firstName}, seu teste grátis começou! Aqui está seu acesso`
    : `${firstName}, seu LashAgenda está ativo! Aqui está seu acesso`;

  const step = (num: number, text: string) => `
    <tr><td style="padding:6px 0;vertical-align:top;width:30px">
      <div style="width:22px;height:22px;border-radius:11px;background:${C.r100};color:${C.r600};font-size:12px;font-weight:700;line-height:22px;text-align:center">${num}</div>
    </td><td style="padding:6px 0;font-size:15px;color:${C.ink};line-height:1.5">${escapeHtml(text)}</td></tr>`;

  const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:0;background:${C.bg};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.bg};padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:${C.card};border-radius:20px;border:1px solid ${C.line};overflow:hidden">
  <tr><td style="background:linear-gradient(135deg,${C.r200},${C.r100});background-color:${C.r200};padding:28px 28px 24px;text-align:center">
    <div style="font-size:13px;letter-spacing:2px;text-transform:uppercase;color:${C.r600};font-weight:700">LashAgenda</div>
    <div style="font-size:26px;line-height:1.25;color:${C.ink};font-weight:700;margin-top:8px">${headline}, ${n}! 🎉</div>
    <div style="font-size:15px;color:${C.r800};margin-top:6px">${status}</div>
  </td></tr>
  <tr><td style="padding:28px">
    <p style="margin:0 0 18px;font-size:15px;color:${C.ink};line-height:1.6">Toque no botão abaixo para entrar no seu app. É por lá que você cuida da sua agenda, das suas clientes e do seu catálogo.</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
      <a href="${appUrl}" style="display:inline-block;background:${C.r600};color:#ffffff;text-decoration:none;font-size:17px;font-weight:700;padding:16px 32px;border-radius:14px">Entrar no meu app</a>
    </td></tr></table>
    <p style="margin:14px 0 0;font-size:13px;color:${C.soft};line-height:1.5;text-align:center">Se o botão não abrir, copie este link e cole no <b>Chrome</b> ou <b>Safari</b>:<br><a href="${appUrl}" style="color:${C.r600};word-break:break-all">${appUrl}</a></p>

    <div style="margin:26px 0 0;padding:16px;border-radius:14px;background:${C.bg};border:1px solid ${C.line}">
      <div style="font-size:12px;letter-spacing:1px;text-transform:uppercase;color:${C.soft};font-weight:700">O link do seu catálogo</div>
      <a href="${catalogUrl}" style="display:block;margin-top:4px;font-size:16px;color:${C.r600};font-weight:700;text-decoration:none">${escapeHtml(catalogLabel)}</a>
      <div style="font-size:13px;color:${C.soft};margin-top:4px">É por ele que suas clientes veem seus serviços e agendam sozinhas.</div>
    </div>

    <div style="margin:26px 0 8px;font-size:16px;font-weight:700;color:${C.ink}">Seus primeiros passos</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      ${ACCESS_EMAIL_STEPS.map((t, i) => step(i + 1, t)).join('')}
    </table>
    <p style="margin:18px 0 0;font-size:14px;color:${C.ink};line-height:1.6">O app te guia em cada passo. 💗</p>
    ${trialNote ? `<p style="margin:14px 0 0;font-size:14px;color:${C.soft};line-height:1.6">${escapeHtml(trialNote)}</p>` : ''}
  </td></tr>
  <tr><td style="padding:18px 28px 26px;border-top:1px solid ${C.line};font-size:13px;color:${C.soft};line-height:1.6;text-align:center">
    Guarde este e-mail: o botão acima sempre te leva para o seu app.<br>
    Ficou com dúvida? <a href="${whatsUrl}" style="color:${C.r600};font-weight:700">Fale com a gente no WhatsApp</a>
  </td></tr>
</table>
</td></tr></table>
</body></html>`;

  const text = `${headline}, ${firstName}! ${status}

Entre no seu app (abra no Chrome ou Safari):
${appUrl}

O link do seu catálogo: ${catalogUrl}

Seus primeiros passos:
${ACCESS_EMAIL_STEPS.map((t, i) => `${i + 1}. ${t}`).join('\n')}
${trialNote ? `\n${trialNote}\n` : ''}
Guarde este e-mail: o link acima sempre te leva para o seu app.
Dúvidas? Fale com a gente no WhatsApp: ${whatsUrl}`;

  return { subject, html, text };
}

export interface PasswordResetEmailInput {
  name: string;
  /** Link já pronto para `/entrar/nova-senha` (vale 1 hora, uma vez só). */
  resetUrl: string;
  supportWhatsapp: string;
}

/** E-mail do "esqueci a senha" (F11.6). Vai pelo Resend, não pelo e-mail
 *  padrão do Supabase (em inglês e com limite baixo de envios). */
export function buildPasswordResetEmailContent(p: PasswordResetEmailInput) {
  const firstName = p.name.trim().split(/\s+/)[0] || 'Lash';
  const n = escapeHtml(firstName);
  const url = escapeHtml(p.resetUrl);
  const whatsUrl = `https://wa.me/${p.supportWhatsapp}?text=${encodeURIComponent('Oi! Preciso de ajuda pra entrar no meu LashAgenda.')}`;
  const subject = 'Crie uma nova senha do seu LashAgenda';

  const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:0;background:${C.bg};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.bg};padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:${C.card};border-radius:20px;border:1px solid ${C.line};overflow:hidden">
  <tr><td style="padding:28px">
    <div style="font-size:13px;letter-spacing:2px;text-transform:uppercase;color:${C.r600};font-weight:700">LashAgenda</div>
    <div style="font-size:22px;line-height:1.3;color:${C.ink};font-weight:700;margin-top:8px">Oi, ${n}! Vamos criar uma nova senha</div>
    <p style="margin:14px 0 20px;font-size:15px;color:${C.ink};line-height:1.6">Recebemos um pedido para trocar a senha do seu LashAgenda. Toque no botão abaixo e escolha a nova senha. O link vale por 1 hora e só funciona uma vez.</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
      <a href="${url}" style="display:inline-block;background:${C.r600};color:#ffffff;text-decoration:none;font-size:17px;font-weight:700;padding:16px 32px;border-radius:14px">Criar nova senha</a>
    </td></tr></table>
    <p style="margin:14px 0 0;font-size:13px;color:${C.soft};line-height:1.5;text-align:center">Se o botão não abrir, copie este link e cole no navegador:<br><a href="${url}" style="color:${C.r600};word-break:break-all">${url}</a></p>
    <p style="margin:22px 0 0;font-size:13px;color:${C.soft};line-height:1.6">Não foi você? Pode ignorar este e-mail: sua senha continua a mesma.</p>
  </td></tr>
  <tr><td style="padding:16px 28px 22px;border-top:1px solid ${C.line};font-size:13px;color:${C.soft};text-align:center">
    Ficou com dúvida? <a href="${whatsUrl}" style="color:${C.r600};font-weight:700">Fale com a gente no WhatsApp</a>
  </td></tr>
</table>
</td></tr></table>
</body></html>`;

  const text = `Oi, ${firstName}! Recebemos um pedido para trocar a senha do seu LashAgenda.

Crie a nova senha por este link (vale por 1 hora e só funciona uma vez):
${p.resetUrl}

Não foi você? Pode ignorar este e-mail: sua senha continua a mesma.
Dúvidas? Fale com a gente no WhatsApp: ${whatsUrl}`;

  return { subject, html, text };
}

export interface TrialReminderInput {
  /** 1 = dia 2, 2 = dia 5, 3 = último dia. */
  step: 1 | 2 | 3;
  name: string;
  slug: string;
  shortCode: string;
  origin: string;
  /** Fim do teste (ISO). */
  endsAt: string;
  /** Checkout do Mensal com o código do estúdio. */
  checkoutUrl: string;
  monthlyPrice: string;
  supportWhatsapp: string;
}

/** Lembretes do teste grátis (2026-12-23). O 1º ajuda a usar; o 2º e o 3º
 *  levam direto ao checkout. O 4 é o aviso de que o teste não assinado vai ser
 *  apagado: nele, `endsAt` é o dia de apagar. */
export function buildTrialReminderContent(p: Omit<TrialReminderInput, 'step'> & { step: 1 | 2 | 3 | 4 }) {
  const firstName = p.name.trim().split(/\s+/)[0] || 'Lash';
  const appUrl = `${p.origin.replace(/\/+$/, '')}/a/${encodeURIComponent(p.shortCode)}`;
  const whatsUrl = `https://wa.me/${p.supportWhatsapp}?text=${encodeURIComponent(`Oi! Estou testando o LashAgenda (${p.slug}) e tenho uma dúvida.`)}`;
  const part = (o: Intl.DateTimeFormatOptions) => new Date(p.endsAt).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', ...o });
  const when = `${part({ day: '2-digit', month: '2-digit' })} às ${part({ hour: '2-digit', minute: '2-digit' })}`;
  const keep = `Assinando antes, os dias que faltam são somados ao seu plano e você garante o preço de lançamento: ${p.monthlyPrice} por mês.`;

  const c = {
    1: {
      subject: `${firstName}, falta pouco para receber agendamentos`,
      title: `${firstName}, deixe seu catálogo com a sua cara`,
      lines: [
        'Seu catálogo já está no ar. Com três ajustes rápidos, suas clientes já podem agendar sozinhas:',
        '1. Troque os serviços e preços de exemplo pelos seus.',
        '2. Coloque os dias e horários em que você atende.',
        '3. Cole o link do catálogo na bio do Instagram.',
        `Seu teste grátis vai até ${when}.`,
      ],
      button: 'Abrir meu app',
      url: appUrl,
    },
    2: {
      subject: `${firstName}, seu teste grátis acaba em ${when.slice(0, 5)}`,
      title: 'Está gostando do seu LashAgenda?',
      lines: [`Seu teste grátis vai até ${when}. Depois disso, sua agenda online fecha até você assinar.`, keep],
      button: 'Gostei, quero ativar',
      url: p.checkoutUrl,
    },
    3: {
      subject: `${firstName}, seu teste grátis está acabando`,
      title: 'Seu teste está acabando',
      lines: [
        `Ele termina em ${when}. Depois disso, suas clientes não conseguem mais agendar pelo seu link.`,
        keep,
        'Você só paga se decidir assinar, e o que você montou fica guardado por 30 dias.',
      ],
      button: 'Continuar com meu LashAgenda',
      url: p.checkoutUrl,
    },
    4: {
      subject: `${firstName}, seu catálogo será apagado em ${when.slice(0, 5)}`,
      title: 'Quer guardar o que você montou?',
      lines: [
        `Seu teste grátis do LashAgenda acabou, e o catálogo "${p.slug}" será apagado em ${when.slice(0, 5)}, com os serviços, as fotos, as clientes e os agendamentos.`,
        `Assinando antes disso, tudo volta na hora, do jeito que você deixou, por ${p.monthlyPrice} por mês.`,
        'Se não quiser continuar, não precisa fazer nada.',
      ],
      button: 'Quero manter meu catálogo',
      url: p.checkoutUrl,
    },
  }[p.step];

  const url = escapeHtml(c.url);
  const appLine = p.step === 1 || p.step === 4 ? '' : `<p style="margin:16px 0 0;font-size:14px;color:${C.soft};text-align:center">Ou <a href="${appUrl}" style="color:${C.r600};font-weight:700">abra seu app</a> para ver como está.</p>`;
  const why =
    p.step === 4
      ? 'Você recebe este e-mail porque fez o teste grátis do LashAgenda. É o último sobre ele.'
      : 'Você recebe este e-mail porque começou o teste grátis do LashAgenda. São no máximo 3 lembretes.';

  const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(c.subject)}</title></head>
<body style="margin:0;padding:0;background:${C.bg};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.bg};padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:${C.card};border-radius:20px;border:1px solid ${C.line};overflow:hidden">
  <tr><td style="padding:28px">
    <div style="font-size:13px;letter-spacing:2px;text-transform:uppercase;color:${C.r600};font-weight:700">LashAgenda</div>
    <div style="font-size:22px;line-height:1.3;color:${C.ink};font-weight:700;margin:8px 0 14px">${escapeHtml(c.title)}</div>
    ${c.lines.map((l) => `<p style="margin:0 0 12px;font-size:15px;color:${C.ink};line-height:1.6">${escapeHtml(l)}</p>`).join('\n    ')}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:20px"><tr><td align="center">
      <a href="${url}" style="display:inline-block;background:${C.r600};color:#ffffff;text-decoration:none;font-size:17px;font-weight:700;padding:16px 32px;border-radius:14px">${c.button}</a>
    </td></tr></table>
    ${appLine}
  </td></tr>
  <tr><td style="padding:16px 28px 22px;border-top:1px solid ${C.line};font-size:13px;color:${C.soft};line-height:1.6;text-align:center">
    Ficou com dúvida? <a href="${whatsUrl}" style="color:${C.r600};font-weight:700">Fale com a gente no WhatsApp</a><br>
    ${why}
  </td></tr>
</table>
</td></tr></table>
</body></html>`;

  const text = `${c.title}

${c.lines.join('\n\n')}

${c.button}: ${c.url}
${p.step === 1 || p.step === 4 ? '' : `Abrir o app: ${appUrl}\n`}
Dúvidas? Fale com a gente no WhatsApp: ${whatsUrl}
${why}`;

  return { subject: c.subject, html, text };
}
