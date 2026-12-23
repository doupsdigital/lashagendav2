// Testes do teste grátis (2026-12-23) — `node scripts/test-trial-rules.mjs`.
import { TRIAL_DAYS, cleanTrialPhone, trialDaysLeft, trialDaysLeftLabel, trialEndsAt, trialSaleNote } from '../src/lib/trial-rules.ts';
import { computePaidUntil, proApprovedDates } from '../src/lib/cakto-rules.ts';

let failures = 0;
function check(name, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}`);
  if (!ok) {
    failures += 1;
    console.log('     esperado:', JSON.stringify(expected), '| veio:', JSON.stringify(actual));
  }
}
const NOW = Date.UTC(2026, 11, 23, 15, 0, 0);
const DAY = 86400000;
const iso = (ms) => new Date(ms).toISOString();

check('teste dura 7 dias', [TRIAL_DAYS, trialEndsAt(NOW)], [7, iso(NOW + 7 * DAY)]);
check('dias que faltam: começo, meio, últimas horas', [trialDaysLeft(trialEndsAt(NOW), NOW), trialDaysLeft(iso(NOW + 4.5 * DAY), NOW), trialDaysLeft(iso(NOW + 3600e3), NOW)], [7, 5, 1]);
check('acabou, sem data ou data inválida: 0', [trialDaysLeft(iso(NOW - 1), NOW), trialDaysLeft(null, NOW), trialDaysLeft('xx', NOW)], [0, 0, 0]);
check('texto dos dias', [trialDaysLeftLabel(5), trialDaysLeftLabel(1), trialDaysLeftLabel(0)], ['faltam 5 dias', 'último dia', 'acabou']);

const paidEarly = Date.parse(computePaidUntil('mensal', iso(NOW + 5 * DAY), NOW));
const paidNow = Date.parse(computePaidUntil('mensal', null, NOW));
const paidLate = Date.parse(computePaidUntil('mensal', iso(NOW - 5 * DAY), NOW));
check('pagou com 5 dias sobrando: eles somam', Math.round((paidEarly - paidNow) / DAY), 5);
check('pagou depois do fim: conta de hoje', paidLate, paidNow);

const proOf = (s) => Math.round((Date.parse(proApprovedDates({ pro_until: null, ...s }, NOW).pro_until) - paidNow) / DAY);
check('Pro direto do teste: os 5 dias somam; teste acabado conta de hoje', [proOf({ plan_status: 'trial', paid_until: iso(NOW + 5 * DAY) }), proOf({ plan_status: 'trial', paid_until: iso(NOW - 5 * DAY) })], [5, 0]);
check('Pro de quem já paga o básico: não soma os dias do básico', proOf({ plan_status: 'active', paid_until: iso(NOW + 5 * DAY) }), 0);

check('venda: dia do teste', [trialSaleNote(iso(NOW), NOW), trialSaleNote(iso(NOW - 2.5 * DAY), NOW), trialSaleNote(iso(NOW - 6.9 * DAY), NOW)], ['veio do teste, dia 1', 'veio do teste, dia 3', 'veio do teste, dia 7']);
check('venda: depois do fim e sem teste', [trialSaleNote(iso(NOW - 9 * DAY), NOW), trialSaleNote(null, NOW)], ['veio do teste, depois que ele acabou', '']);

check('celular: formatos aceitos dão o mesmo número', ['(62) 99999-8888', '62999998888', '+55 62 99999-8888'].map(cleanTrialPhone), Array(3).fill('5562999998888'));
check('DDD 55 não vira código do país', cleanTrialPhone('55 99999-8888'), '5555999998888');
check('recusa fixo, curto, vazio, DDD com zero', ['(62) 3333-4444', '99999-8888', '', '(10) 99999-8888', null, 62999998888].map(cleanTrialPhone), Array(6).fill(null));

console.log(failures ? `\n${failures} caso(s) falharam.` : '\nTodos os casos passaram.');
process.exit(failures ? 1 : 0);
