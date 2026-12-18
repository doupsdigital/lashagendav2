// Testes do plano Pro (parte 2, P1) — `node scripts/test-plan-access.mjs`.
import { ACCESS_GRACE_MS, hasProAccess, isProFeature, studioHasFeature } from '../src/lib/studio-access.ts';

let failures = 0;
function check(name, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}`);
  if (!ok) {
    failures += 1;
    console.log('     esperado:', JSON.stringify(expected), '| veio:', JSON.stringify(actual));
  }
}

const NOW = Date.UTC(2026, 11, 17, 12, 0, 0);
const DAY = 24 * 60 * 60 * 1000;
const iso = (ms) => new Date(ms).toISOString();

check('sem estúdio: sem Pro', hasProAccess(null, NOW), false);
check('básico (sem colunas do Pro): sem Pro', hasProAccess({}, NOW), false);
check('pro_until no futuro: tem Pro', hasProAccess({ pro_until: iso(NOW + 10 * DAY) }, NOW), true);
check('venceu ontem: ainda na folga', hasProAccess({ pro_until: iso(NOW - DAY) }, NOW), true);
check('venceu além da folga: sem Pro', hasProAccess({ pro_until: iso(NOW - ACCESS_GRACE_MS - 1000) }, NOW), false);
check('data inválida: sem Pro', hasProAccess({ pro_until: 'xx' }, NOW), false);
check('Pro à mão: tem Pro, mesmo sem data', hasProAccess({ manual_pro: true }, NOW), true);
check('Pro à mão: tem Pro, mesmo vencido', hasProAccess({ manual_pro: true, pro_until: iso(NOW - 90 * DAY) }, NOW), true);

check('ficha é do Pro', isProFeature('client_records'), true);
check('relatórios são do Pro', isProFeature('reports'), true);
check('sinal contra falta é do Pro', isProFeature('deposit'), true);
check('cartão fidelidade é do Pro', isProFeature('loyalty'), true);
check('agendamento é do básico', isProFeature('booking'), false);
check('clientes são do básico', isProFeature('clients'), false);
check('avisos são do básico', isProFeature('push'), false);

const basico = { pro_until: null, manual_pro: false };
const pro = { pro_until: iso(NOW + 20 * DAY), manual_pro: false };
check('básico: sem ficha', studioHasFeature(basico, 'client_records', NOW), false);
check('básico: sem relatórios', studioHasFeature(basico, 'reports', NOW), false);
check('básico: sem sinal contra falta', studioHasFeature(basico, 'deposit', NOW), false);
check('básico: sem cartão fidelidade', studioHasFeature(basico, 'loyalty', NOW), false);
check('básico: com agendamento', studioHasFeature(basico, 'booking', NOW), true);
check('básico: com clientes', studioHasFeature(basico, 'clients', NOW), true);
check('Pro: com ficha', studioHasFeature(pro, 'client_records', NOW), true);
check('Pro: com relatórios', studioHasFeature(pro, 'reports', NOW), true);

console.log(failures ? `\n${failures} caso(s) falharam.` : '\nTodos os casos passaram.');
process.exit(failures ? 1 : 0);
