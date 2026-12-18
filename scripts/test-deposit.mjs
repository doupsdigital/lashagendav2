// Testes do sinal contra falta (Pro, parte 2 D) — `node scripts/test-deposit.mjs`.
import {
  awaitingDeposit,
  cleanDepositSettings,
  deadlineLabel,
  depositLabel,
  depositProofMessage,
  depositToRequest,
  parseDepositAmount,
} from '../src/lib/scheduling/deposit.ts';

let failures = 0;
function check(name, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}`);
  if (!ok) {
    failures += 1;
    console.log('     esperado:', JSON.stringify(expected), '| veio:', JSON.stringify(actual));
  }
}

// Valor digitado
check('valor: "30" → 30', parseDepositAmount('30'), 30);
check('valor: "30,50" e "R$ 30,50" → 30.5', [parseDepositAmount('30,50'), parseDepositAmount('R$ 30,50')], [30.5, 30.5]);
check('valor: "1.200,00" → 1200', parseDepositAmount('1.200,00'), 1200);
check('valor: "30.5" (ponto decimal) → 30.5', parseDepositAmount('30.5'), 30.5);
check('valor: vazio → null', parseDepositAmount('  '), null);
check('valor: "abc" e "3,555" → inválido', [Number.isNaN(parseDepositAmount('abc')), Number.isNaN(parseDepositAmount('3,555'))], [true, true]);

// Configuração
const base = { enabled: true, amount: '30', pixKey: ' meu@email.com ', deadlineHours: 2 };
check('ligado e completo: aceita e limpa a chave', cleanDepositSettings(base), {
  ok: true,
  data: { enabled: true, amount: 30, pixKey: 'meu@email.com', deadlineHours: 2 },
});
check('ligado sem valor: pede o valor', cleanDepositSettings({ ...base, amount: '' }).field, 'amount');
check('ligado com valor zero: pede o valor', cleanDepositSettings({ ...base, amount: '0' }).field, 'amount');
check('ligado com valor acima do teto: recusa', cleanDepositSettings({ ...base, amount: '9000' }).field, 'amount');
check('ligado sem chave Pix: pede a chave', cleanDepositSettings({ ...base, pixKey: '' }).field, 'pixKey');
check('prazo inválido: recusa', cleanDepositSettings({ ...base, deadlineHours: 0 }).field, 'deadlineHours');
check('desligado sem nada: aceita', cleanDepositSettings({ enabled: false, amount: '', pixKey: '', deadlineHours: 2 }), {
  ok: true,
  data: { enabled: false, amount: null, pixKey: '', deadlineHours: 2 },
});
check('desligado guarda o que já tinha', cleanDepositSettings({ ...base, enabled: false }).data, { enabled: false, amount: 30, pixKey: 'meu@email.com', deadlineHours: 2 });

// Quando pedir
const on = { enabled: true, amount: 30, pixKey: 'chave', deadlineHours: 2 };
check('pede com Pro e ligado', depositToRequest(on, true), 30);
check('não pede sem o Pro', depositToRequest(on, false), null);
check('não pede desligado', depositToRequest({ ...on, enabled: false }, true), null);
check('não pede sem chave Pix', depositToRequest({ ...on, pixKey: '' }, true), null);
check('não pede sem valor', depositToRequest({ ...on, amount: null }, true), null);

// Textos
check('valor formatado', [depositLabel(30), depositLabel(30.5), depositLabel(1200)], ['R$ 30,00', 'R$ 30,50', 'R$ 1.200,00']);
check('prazo', [deadlineLabel(1), deadlineLabel(2), deadlineLabel(24), deadlineLabel(48)], ['em até 1 hora', 'em até 2 horas', 'em até 1 dia', 'em até 2 dias']);
check(
  'mensagem do comprovante',
  depositProofMessage({ ownerName: 'Fernanda Lima', services: 'Volume Russo', dateLabel: 'sábado, 20/12', time: '14:00', amount: 30 }),
  'Oi, Fernanda! Agendei Volume Russo para sábado, 20/12 às 14:00 e enviei o sinal de R$ 30,00. Segue o comprovante:'
);

// Situação do agendamento
check('aguardando sinal', awaitingDeposit({ status: 'pending', deposit_amount: 30, deposit_paid_at: null }), true);
check('aguardando sem sinal pedido: não', awaitingDeposit({ status: 'pending', deposit_amount: null, deposit_paid_at: null }), false);
check('confirmado: não', awaitingDeposit({ status: 'confirmed', deposit_amount: 30, deposit_paid_at: '2026-12-18T10:00:00Z' }), false);

if (failures) {
  console.log(`\n${failures} FAIL`);
  process.exit(1);
}
console.log('\nTudo certo.');
