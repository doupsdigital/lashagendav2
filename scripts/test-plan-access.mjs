// Testes do plano Pro (parte 2, P1) — `node scripts/test-plan-access.mjs`.
import { ACCESS_GRACE_MS, hasPaidAccess, hasProAccess, isAccessLapsed, isPreviewStudio, isProFeature, isTrialStudio, studioHasFeature } from '../src/lib/studio-access.ts';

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

// Teste grátis (2026-12-23): app completo até a data, sem a folga do pagante.
const teste = (ms) => ({ plan_status: 'trial', paid_until: iso(NOW + ms), manual_plan: false });
check('teste rodando: app liberado', [hasPaidAccess(teste(DAY), NOW), isAccessLapsed(teste(DAY), NOW)], [true, false]);
check('teste acabou há 1 segundo: bloqueia, sem folga', [hasPaidAccess(teste(-1000), NOW), isAccessLapsed(teste(-1000), NOW)], [false, true]);
check('pagante vencido há 1 segundo: ainda na folga', isAccessLapsed({ ...teste(-1000), plan_status: 'active' }, NOW), false);
check('teste sem data: bloqueia', isAccessLapsed({ plan_status: 'trial', paid_until: null, manual_plan: false }, NOW), true);
check('teste acabado, mas liberado à mão: acesso', hasPaidAccess({ ...teste(-DAY), manual_plan: true }, NOW), true);
check('teste não é prévia, e só ele é teste', [isPreviewStudio(teste(DAY)), isTrialStudio(teste(DAY)), isTrialStudio({ plan_status: 'active' }), isTrialStudio(null)], [false, true, false, false]);
check('teste: sem recursos do Pro', [studioHasFeature(teste(DAY), 'client_records', NOW), studioHasFeature(teste(DAY), 'deposit', NOW), studioHasFeature(teste(DAY), 'booking', NOW)], [false, false, true]);

console.log(failures ? `\n${failures} caso(s) falharam.` : '\nTodos os casos passaram.');
process.exit(failures ? 1 : 0);
