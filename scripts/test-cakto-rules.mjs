// Testes das regras da Cakto e do Pro (parte 2, P3) — `node scripts/test-cakto-rules.mjs`.
import {
  CAKTO_GRACE_MS,
  basicRevokePaidUntil,
  computePaidUntil,
  hasPaidPro,
  parseCaktoProductMap,
  proApprovedDates,
  resolveCaktoProductKey,
  revokedUntil,
} from '../src/lib/cakto-rules.ts';

let failures = 0;
function check(name, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}`);
  if (!ok) {
    failures += 1;
    console.log('     esperado:', JSON.stringify(expected), '| veio:', JSON.stringify(actual));
  }
}

const NOW = Date.parse('2026-12-17T15:00:00Z');
const iso = (ms) => new Date(ms).toISOString();
const DAY = 86400000;

// Mapa de produtos
const map = parseCaktoProductMap(' aaa:mensal, bbb:anual ,ccc:pro_mensal,ddd:vip,:mensal,eee:');
check('mapa: aceita mensal, anual e pro_mensal; ignora chave desconhecida e partes vazias', map, { aaa: 'mensal', bbb: 'anual', ccc: 'pro_mensal' });
check('mapa vazio sem a variável', parseCaktoProductMap(undefined), {});
check('produto Pro pelo short_id', resolveCaktoProductKey(map, ['id-que-nao-existe', 'ccc']), 'pro_mensal');
check('produto básico', resolveCaktoProductKey(map, ['aaa']), 'mensal');
check('produto de fora (outro produto da conta) = nada', resolveCaktoProductKey(map, ['zzz']), null);

// Datas
check('mensal soma 1 mês a partir de hoje', computePaidUntil('mensal', null, NOW), '2027-01-17T15:00:00.000Z');
check('anual soma 1 ano a partir do vencimento futuro', computePaidUntil('anual', '2027-02-01T00:00:00.000Z', NOW), '2028-02-01T00:00:00.000Z');

const fresh = proApprovedDates({ pro_until: null, paid_until: iso(NOW + 5 * DAY) }, NOW);
check('Pro novo: +1 mês de Pro e o básico vai junto', fresh, { pro_until: '2027-01-17T15:00:00.000Z', paid_until: '2027-01-17T15:00:00.000Z' });
const fromAnual = proApprovedDates({ pro_until: null, paid_until: '2027-06-01T00:00:00.000Z' }, NOW);
check('Pro com anual mais longo: o básico não encolhe', fromAnual, { pro_until: '2027-01-17T15:00:00.000Z', paid_until: '2027-06-01T00:00:00.000Z' });
const renewal = proApprovedDates({ pro_until: '2027-01-17T15:00:00.000Z', paid_until: '2027-01-17T15:00:00.000Z' }, NOW + 28 * DAY);
check('renovação do Pro: soma a partir do vencimento atual', renewal.pro_until, '2027-02-17T15:00:00.000Z');

// Pro pago valendo
check('Pro pago: sem data = não', hasPaidPro({ pro_until: null }, NOW), false);
check('Pro pago: dentro da folga = sim', hasPaidPro({ pro_until: iso(NOW - 2 * DAY) }, NOW), true);
check('Pro pago: passou da folga = não', hasPaidPro({ pro_until: iso(NOW - 4 * DAY) }, NOW), false);

// Reembolsos
check('corte na hora: já antes da folga', Date.parse(revokedUntil(NOW)) + CAKTO_GRACE_MS < NOW, true);
check('cancelamento depois do reembolso: Pro cortado não conta como pago (webhook ignora)', hasPaidPro({ pro_until: revokedUntil(NOW) }, NOW + 60_000), false);
check('reembolso do básico sem Pro: corta', Date.parse(basicRevokePaidUntil({ pro_until: null }, NOW)) + CAKTO_GRACE_MS < NOW, true);
check('reembolso do básico com Pro pago: acesso fica até o fim do Pro', basicRevokePaidUntil({ pro_until: '2027-01-17T15:00:00.000Z' }, NOW), '2027-01-17T15:00:00.000Z');

console.log(failures ? `\n${failures} caso(s) falharam.` : '\nTodos os casos passaram.');
process.exit(failures ? 1 : 0);
