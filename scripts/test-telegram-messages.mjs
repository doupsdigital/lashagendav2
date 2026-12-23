// Testes dos avisos do Telegram (F12.4) — `node scripts/test-telegram-messages.mjs`.
import {
  envTag,
  previewCreatedMessage,
  saleMessage,
  canceledMessage,
  renewalRefusedMessage,
  revokedMessage,
  webhookErrorMessage,
  webhookRejectedMessage,
  proSaleMessage,
  proCanceledMessage,
  proRenewalRefusedMessage,
  proRevokedMessage,
  basicEventWithProMessage,
  trialStartedMessage,
} from '../src/lib/telegram-messages.ts';

let failures = 0;
function check(name, ok, extra) {
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}`);
  if (!ok) {
    failures += 1;
    if (extra !== undefined) console.log('     ', JSON.stringify(extra));
  }
}
const AT = new Date('2026-11-27T15:30:00Z');
const HEALTH = /anamnese|sa[úu]de|alergi|gestant|gravid|medicament|doen[çc]a|cl[íi]nic|prontu[áa]rio/i;

check('produção sem marca; resto marcado como teste', envTag('production') === '' && envTag('preview').includes('[teste]') && envTag(undefined).includes('[teste]'));

const prev = previewCreatedMessage({ name: 'Ana Lima', slug: 'ana-lima' });
check('prévia: resumida (2 linhas, nome e link)', prev.split('\n').length === 2 && prev.includes('Ana Lima') && prev.includes('https://ana-lima.lashagenda.com'), prev);

const sale = saleMessage({ plan: 'anual', priceLabel: 'R$ 197,00', buyerName: 'Ana', slug: 'ana', withoutPreview: false, emailNote: 'e-mail de acesso enviado', at: AT });
check('venda: plano, preço, nome, link, hora de São Paulo, e-mail', sale.includes('Anual R$ 197,00') && sale.includes('👤 Ana') && sale.includes('27/11/2026, 12:30') && sale.includes('📧 e-mail de acesso enviado') && !sale.includes('Sem prévia'), sale);
const saleNoPrev = saleMessage({ plan: 'mensal', priceLabel: 'R$ 24,90', buyerName: 'Bia', slug: 'bia', withoutPreview: true, emailNote: '', at: AT });
check('venda sem prévia: aviso para conferir, sem linha de e-mail vazia', saleNoPrev.includes('Sem prévia') && saleNoPrev.includes('Mensal') && !saleNoPrev.includes('📧'), saleNoPrev);

check('cancelamento: data de acesso em São Paulo', canceledMessage({ name: 'Ana', slug: 'ana', paidUntil: '2026-12-01T02:00:00Z' }).includes('Acesso até 30/11/2026'));
check('renovação recusada: menciona a folga', renewalRefusedMessage({ name: null, slug: 'x', paidUntil: null }).includes('Sem nome') && renewalRefusedMessage({ name: 'A', slug: 'x', paidUntil: null }).includes('folga'));
check('reembolso e chargeback', revokedMessage({ kind: 'refund', name: 'A', slug: 'a', at: AT }).includes('Reembolso') && revokedMessage({ kind: 'chargeback', name: 'A', slug: 'a', at: AT }).includes('Chargeback'));

const err = webhookErrorMessage({ event: 'purchase_approved', detail: 'x'.repeat(500), slug: null, at: AT });
check('erro: evento, detalhe cortado em 300, link do admin, sem link de estúdio', err.includes('purchase_approved') && err.includes('x'.repeat(300) + '…') && !err.includes('x'.repeat(301)) && err.includes('/admin/cakto') && !err.includes('🔗'), err.length);
check('erro com estúdio: traz o link', webhookErrorMessage({ event: null, detail: 'falhou', slug: 'ana', at: AT }).includes('https://ana.lashagenda.com'));
check('segredo errado: aviso com o admin', webhookRejectedMessage(AT).includes('segredo') && webhookRejectedMessage(AT).includes('/admin/cakto'));

// LashAgenda Pro (parte 2, P3)
const proFromMensal = proSaleMessage({ priceLabel: 'R$ 39,90', name: 'Ana', slug: 'ana', basicPlan: 'mensal', basicPaidUntil: null, at: AT });
check('venda Pro: preço, link e lembrete de cancelar o mensal', proFromMensal.includes('Pro') && proFromMensal.includes('R$ 39,90/mês') && proFromMensal.includes('https://ana.lashagenda.com') && proFromMensal.includes('cancele a assinatura básica'), proFromMensal);
const proFromAnual = proSaleMessage({ priceLabel: 'R$ 39,90', name: 'Ana', slug: 'ana', basicPlan: 'anual', basicPaidUntil: '2027-03-01T12:00:00Z', at: AT });
check('venda Pro vindo do anual: data do anual, sem "cancele"', proFromAnual.includes('Anual pago até 01/03/2027') && !proFromAnual.includes('cancele'), proFromAnual);
const proNew = proSaleMessage({ priceLabel: 'R$ 39,90', name: null, slug: 'x', basicPlan: null, basicPaidUntil: null, at: AT });
check('venda Pro sem básico antes: sem lembrete', !proNew.includes('👉') && !proNew.includes('ℹ️') && proNew.includes('Sem nome'), proNew);
check('Pro cancelado: data do Pro', proCanceledMessage({ name: 'A', slug: 'a', proUntil: '2026-12-01T02:00:00Z' }).includes('Pro até 30/11/2026'));
check('Pro recusado: menciona a folga', proRenewalRefusedMessage({ name: 'A', slug: 'a', proUntil: null }).includes('folga'));
const proRev = proRevokedMessage({ kind: 'chargeback', name: 'A', slug: 'a', paidUntil: '2027-01-10T12:00:00Z', at: AT });
check('reembolso do Pro: corta só o Pro e mostra até quando vai o básico', proRev.includes('Chargeback do Pro') && proRev.includes('10/01/2027'), proRev);
const basicWithPro = basicEventWithProMessage({ what: 'canceled', name: 'A', slug: 'a', proUntil: null });
check('básico cancelado com Pro: avisa que segue no Pro', basicWithPro.includes('cancelado') && basicWithPro.includes('segue no Pro'), basicWithPro);

const trial = trialStartedMessage({ name: 'Ana', slug: 'ana', endsAt: '2026-12-04T15:30:00Z', emailNote: 'e-mail de acesso enviado', at: AT });
check('teste grátis: nome, link, data do fim e e-mail', trial.includes('teste grátis') && trial.includes('👤 Ana') && trial.includes('Teste até 04/12/2026') && trial.includes('📧'), trial);
const saleTrial = saleMessage({ plan: 'mensal', priceLabel: 'R$ 24,90', buyerName: 'Ana', slug: 'ana', withoutPreview: false, trialNote: 'veio do teste, dia 3', emailNote: '', at: AT });
check('venda do teste: diz o dia; venda comum não fala de teste', saleTrial.includes('veio do teste, dia 3') && !sale.includes('teste,') && !sale.includes('🧪'), saleTrial);

const all = [trial, saleTrial, proFromMensal, proFromAnual, proNew, proRev, basicWithPro, prev, sale, saleNoPrev, canceledMessage({ name: 'A', slug: 'a', paidUntil: null }), renewalRefusedMessage({ name: 'A', slug: 'a', paidUntil: null }), revokedMessage({ kind: 'refund', name: 'A', slug: 'a', at: AT }), err, webhookRejectedMessage(AT)];
check('nenhum aviso fala de saúde', all.every((m) => !HEALTH.test(m)));
check('todos cabem no limite do Telegram (4096)', all.every((m) => m.length < 4096));

console.log(failures ? `\n${failures} caso(s) falharam.` : '\nTodos os casos passaram.');
process.exit(failures ? 1 : 0);
