// Entrega do acesso (2026-12-23) — `node scripts/test-email-delivery.mjs`.
import { createHmac } from 'node:crypto';
import { buildAccessWhatsappMessage, whatsappSendUrl } from '../src/lib/access-whatsapp.ts';
import { blocksEmail, emailProblemFromEvent, emailProblemReason, isValidResendSignature } from '../src/lib/resend-webhook.ts';
import { emailProblemMessage } from '../src/lib/telegram-messages.ts';

let failures = 0;
function check(name, ok) {
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}`);
  if (!ok) failures += 1;
}
const HEALTH = /anamnese|sa[úu]de|alergi|gestant|gravid|medicament|doen[çc]a|cl[íi]nic|prontu[áa]rio/i;

// Mensagem do WhatsApp
const base = { name: 'fernanda Lima', slug: 'fernanda-lima', shortCode: 'Ab3xYz9', productionDomain: 'lashagenda.com' };
const msg = buildAccessWhatsappMessage({ ...base, origin: 'https://lashagenda.com' });
check('mensagem: primeiro nome com maiúscula', msg.startsWith('Oi, Fernanda! '));
check('mensagem: link do app e do catálogo', msg.includes('https://lashagenda.com/a/Ab3xYz9') && msg.includes('https://fernanda-lima.lashagenda.com'));
check('mensagem: no teste o catálogo é /c/<slug>', buildAccessWhatsappMessage({ ...base, origin: 'https://x.vercel.app/' }).includes('https://x.vercel.app/c/fernanda-lima'));
const trialMsg = buildAccessWhatsappMessage({ ...base, origin: 'https://lashagenda.com', trialEndsAt: '2026-12-31T01:00:00Z' });
check('mensagem do teste: data do fim, sem "assinatura confirmada"', trialMsg.includes('até 30/12') && !trialMsg.includes('assinatura') && msg.includes('assinatura foi confirmada'));
const help = buildAccessWhatsappMessage({ ...base, origin: 'https://lashagenda.com', trialEndsAt: '2027-01-04T22:00:00Z', kind: 'help' });
check('já mexeu: apresenta, links, data e oferece ajuda', help.startsWith('Oi, Fernanda! Tudo bem? 😊') && help.includes('Aqui é do LashAgenda 💕 Vi que você já começou') && help.includes('https://lashagenda.com/a/Ab3xYz9') && help.includes('https://fernanda-lima.lashagenda.com') && help.includes('até 04/01') && help.includes('é só me chamar aqui'));
const follow = buildAccessWhatsappMessage({ ...base, origin: 'https://lashagenda.com', trialEndsAt: '2027-01-04T22:00:00Z', kind: 'followup' });
check('follow-up: pergunta se usou, links e data', follow.includes('conseguiu dar uma olhada?') && follow.includes('https://lashagenda.com/a/Ab3xYz9') && follow.includes('https://fernanda-lima.lashagenda.com') && follow.includes('até 04/01 😉'));
check('fora do teste, tipo ignorado = mensagem de assinatura', buildAccessWhatsappMessage({ ...base, origin: 'https://lashagenda.com', kind: 'followup' }) === msg);
check('mensagens novas sem termos de saúde', !HEALTH.test(help) && !HEALTH.test(follow));
check('mensagem: sem nome não sobra vírgula', buildAccessWhatsappMessage({ ...base, name: ' ', origin: 'https://lashagenda.com' }).startsWith('Oi! '));
check('mensagem: sem termos de saúde', !HEALTH.test(msg));
check('link do WhatsApp: número e texto inteiros', new URL(whatsappSendUrl('5562999998888', msg)).searchParams.get('text') === msg);

// Eventos do Resend
check('eventos de problema reconhecidos', ['bounced', 'delivery_delayed', 'failed', 'suppressed'].every((t) => emailProblemFromEvent(`email.${t}`)));
check('eventos normais ignorados', ['email.sent', 'email.delivered', 'email.opened', undefined].every((t) => emailProblemFromEvent(t) === null));

// Assinatura
const secret = `whsec_${Buffer.from('segredo-de-teste-123').toString('base64')}`;
const nowMs = 1_800_000_000_000;
const timestamp = String(nowMs / 1000);
const body = '{"type":"email.bounced"}';
const sig = (b, t = timestamp) => `v1,${createHmac('sha256', Buffer.from('segredo-de-teste-123')).update(`msg_1.${t}.${b}`).digest('base64')}`;
const ok = { secret, id: 'msg_1', timestamp, signature: sig(body), body, nowMs };
check('assinatura certa passa', isValidResendSignature(ok));
check('duas assinaturas: basta uma certa', isValidResendSignature({ ...ok, signature: `v1,AAAA ${sig(body)}` }));
check('corpo alterado é recusado', !isValidResendSignature({ ...ok, body: body + ' ' }));
check('sem segredo configurado é recusado', !isValidResendSignature({ ...ok, secret: undefined }));
check('sem cabeçalho é recusado', !isValidResendSignature({ ...ok, signature: null }));
const old = String(nowMs / 1000 - 3600);
check('aviso antigo é recusado', !isValidResendSignature({ ...ok, timestamp: old, signature: sig(body, old) }));

// Aviso no Telegram
const AT = new Date('2026-11-27T15:30:00Z');
const known = emailProblemMessage({ problem: 'bounced', subject: 'Seu acesso', name: 'Ana', slug: 'ana', at: AT });
check('aviso: nome, link, assunto e hora', ['👤 Ana', 'https://ana.lashagenda.com', 'Seu acesso', '27/11/2026, 12:30'].every((t) => known.includes(t)));
check('aviso: sem estúdio manda conferir no Resend', emailProblemMessage({ problem: 'failed', subject: null, name: null, slug: null, at: AT }).includes('Resend'));
check('aviso: sem termos de saúde', !HEALTH.test(known));

// Motivo da recusa
const reason = (bounce) => emailProblemReason({ bounce });
check('motivo: e-mail que não existe', reason({ type: 'Permanent', subType: 'General', message: "550 5.1.1 The email account that you tried to reach does not exist." }).includes('digitação'));
check('motivo: NoEmail do provedor', reason({ type: 'Permanent', subType: 'NoEmail', message: '' }).includes('digitação'));
check('motivo: caixa cheia', reason({ type: 'Transient', subType: 'MailboxFull', message: '552 5.2.2 over quota' }) === 'caixa de entrada cheia');
check('motivo: bloqueio do Gmail', reason({ type: 'Transient', subType: 'General', message: '421 4.7.28 unusual rate of unsolicited mail' }).includes('bloqueou'));
check('motivo: lista do Resend', reason({ type: 'Permanent', subType: 'Suppressed', message: '' }).includes('Resend'));
check('motivo: desconhecido mostra a resposta', reason({ message: 'algo estranho aconteceu' }) === 'resposta do provedor: algo estranho aconteceu');
check('motivo: bloqueado sem dados explica a lista do Resend', emailProblemReason({ to: ['x@gmail.com'] }, 'suppressed').includes('bloqueado pelo Resend'));
check('motivo: recusado sem dados continua de fora', emailProblemReason({}, 'bounced') === null);
check('motivo: sem dados fica de fora', emailProblemReason({}) === null && emailProblemReason(undefined) === null);
const withReason = emailProblemMessage({ problem: 'bounced', subject: 'Seu acesso', name: 'Ana', slug: 'ana', to: 'ana@gmail.com', reason: 'caixa de entrada cheia', at: AT });
check('aviso: mostra e-mail e motivo', withReason.includes('📧 ana@gmail.com') && withReason.includes('❓ Motivo: caixa de entrada cheia'));
check('bloqueio: recusa, falha e bloqueio bloqueiam; atraso não', blocksEmail('bounced') && blocksEmail('failed') && blocksEmail('suppressed') && !blocksEmail('delayed'));
check('aviso: diz que não manda mais', withReason.includes('🚫 Não mandamos mais e-mail para esse endereço'));
check('aviso de atraso: sem a linha de bloqueio', !emailProblemMessage({ problem: 'delayed', subject: null, name: null, slug: null, at: AT }).includes('🚫'));
check('aviso: sem motivo não sobra linha', !known.includes('Motivo') && !known.includes('📧'));

console.log(failures ? `\n${failures} caso(s) falharam.` : '\nTodos os casos passaram.');
process.exit(failures ? 1 : 0);
