// Testes do cartão fidelidade (Pro, parte 2 H) — `node scripts/test-loyalty.mjs`.
import {
  cleanLoyaltySettings,
  countsForLoyalty,
  loyaltyActive,
  loyaltyCard,
  loyaltyClientText,
  loyaltySettingsFromRow,
  nextLoyaltyStartedAt,
  remainingLabel,
} from '../src/lib/clients/loyalty.ts';

let failures = 0;
function check(name, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}`);
  if (!ok) {
    failures += 1;
    console.log('     esperado:', JSON.stringify(expected), '| veio:', JSON.stringify(actual));
  }
}

const S1 = '11111111-1111-4111-8111-111111111111';
const S2 = '22222222-2222-4222-8222-222222222222';
const OUTRO = '33333333-3333-4333-8333-333333333333';

// Configuração
const ok = cleanLoyaltySettings({ enabled: true, goal: 10, reward: '  uma manutenção   grátis ', serviceIds: [S1, S1, OUTRO, 'x'] }, [S1, S2]);
check('config: limpa prêmio, tira repetido e serviço de fora', ok, { ok: true, data: { enabled: true, goal: 10, reward: 'uma manutenção grátis', serviceIds: [S1] } });
check('config: ligado sem prêmio → erro no prêmio', cleanLoyaltySettings({ enabled: true, goal: 10, reward: '', serviceIds: [S1] }, [S1]).field, 'reward');
check('config: ligado sem serviço → erro nos serviços', cleanLoyaltySettings({ enabled: true, goal: 10, reward: 'brinde', serviceIds: [] }, [S1]).field, 'serviceIds');
check('config: meta 2 ou 31 → erro', [cleanLoyaltySettings({ enabled: false, goal: 2 }, []).field, cleanLoyaltySettings({ enabled: false, goal: 31 }, []).field], ['goal', 'goal']);
check('config: meta quebrada → erro', cleanLoyaltySettings({ enabled: false, goal: 5.5 }, []).field, 'goal');
check('config: desligado não exige nada', cleanLoyaltySettings({ enabled: false, goal: 10, reward: '', serviceIds: [] }, []).ok, true);
check('config: prêmio longo demais → erro', cleanLoyaltySettings({ enabled: true, goal: 10, reward: 'x'.repeat(61), serviceIds: [S1] }, [S1]).field, 'reward');

// Data de início
check('início: liga às 15h → vale desde a meia-noite de SP', nextLoyaltyStartedAt(null, true, '2026-12-18T18:00:00Z'), '2026-12-18T03:00:00.000Z');
check('início: liga às 23h de SP (02h UTC do dia seguinte) → mesmo dia em SP', nextLoyaltyStartedAt(null, true, '2026-12-19T02:00:00Z'), '2026-12-18T03:00:00.000Z');
check('início: desligado e nunca ligou fica vazio', nextLoyaltyStartedAt(null, false, '2026-12-18T10:00:00Z'), null);
check('início: religar mantém a data antiga', nextLoyaltyStartedAt('2026-01-01T00:00:00Z', true, '2026-12-18T10:00:00Z'), '2026-01-01T00:00:00Z');

// Valendo?
const settings = { enabled: true, goal: 10, reward: 'brinde', serviceIds: [S1, S2], startedAt: '2026-12-01T00:00:00Z' };
check('ativo: completo e com Pro', loyaltyActive(settings, true), true);
check('ativo: sem Pro não', loyaltyActive(settings, false), false);
check('ativo: desligado não', loyaltyActive({ ...settings, enabled: false }, true), false);

// O que conta selo
const a = (status, starts_at, serviceIds) => ({ status, starts_at, serviceIds });
check('conta: concluído, depois do início, com serviço marcado', countsForLoyalty(a('completed', '2026-12-05T13:00:00Z', [S1]), settings), true);
check('conta: 2 serviços marcados no mesmo atendimento = ainda 1 (só diz sim)', countsForLoyalty(a('completed', '2026-12-05T13:00:00Z', [S1, S2]), settings), true);
check('não conta: serviço não marcado', countsForLoyalty(a('completed', '2026-12-05T13:00:00Z', [OUTRO]), settings), false);
check('conta: um marcado e um não', countsForLoyalty(a('completed', '2026-12-05T13:00:00Z', [OUTRO, S2]), settings), true);
check('não conta: antes de ligar', countsForLoyalty(a('completed', '2026-11-30T13:00:00Z', [S1]), settings), false);
check('não conta: falta, cancelado, confirmado', ['no_show', 'canceled', 'confirmed', 'pending'].map((s) => countsForLoyalty(a(s, '2026-12-05T13:00:00Z', [S1]), settings)), [false, false, false, false]);
check('não conta: serviço apagado (sem id)', countsForLoyalty(a('completed', '2026-12-05T13:00:00Z', [null]), settings), false);

// Cartão
check('cartão: 6 de 10', loyaltyCard(6, 0, 10), { stamps: 6, goal: 10, remaining: 4, ready: false });
check('cartão: 10 de 10 completo', loyaltyCard(10, 0, 10), { stamps: 10, goal: 10, remaining: 0, ready: true });
check('cartão: depois do prêmio usado, sobra continua', loyaltyCard(12, 10, 10), { stamps: 2, goal: 10, remaining: 8, ready: false });
check('cartão: nunca negativo', loyaltyCard(3, 10, 10).stamps, 0);
check('faltam: 1 e 4', [remainingLabel(1), remainingLabel(4)], ['falta 1', 'faltam 4']);

// Texto para a cliente
check('cliente: faltam 4', loyaltyClientText(loyaltyCard(6, 0, 10), 'uma manutenção grátis'), 'Faltam 4 atendimentos para você ganhar: uma manutenção grátis.');
check('cliente: falta 1', loyaltyClientText(loyaltyCard(9, 0, 10), 'brinde'), 'Falta 1 atendimento para você ganhar: brinde.');
check('cliente: completou', loyaltyClientText(loyaltyCard(10, 0, 10), 'brinde'), 'Você completou o cartão e ganhou: brinde! É só usar no seu próximo atendimento.');

// Linha do banco
check('banco: vazio vira padrão desligado', loyaltySettingsFromRow({}), { enabled: false, goal: 10, reward: '', serviceIds: [], startedAt: null });
check('banco: meta fora da faixa vira 10', loyaltySettingsFromRow({ loyalty_goal: 99 }).goal, 10);

if (failures) {
  console.log(`\n${failures} FAIL`);
  process.exit(1);
}
console.log('\nTudo certo.');
