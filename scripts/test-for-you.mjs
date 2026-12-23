// Cartão "Para você" do Início (2026-12-23) — `node scripts/test-for-you.mjs`.
import { existsSync } from 'node:fs';
import { forYouOrder, nextForYou, parseForYouMemory, rememberForYou } from '../src/lib/for-you-pick.ts';
import { FOR_YOU_AVAILABLE, FOR_YOU_PRODUCTS, forYouUrl } from '../src/lib/for-you-products.ts';

let failures = 0;
function check(name, actual, expected = true) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}`);
  if (!ok) {
    failures += 1;
    console.log('     esperado:', JSON.stringify(expected), '| veio:', JSON.stringify(actual));
  }
}
const NOW = Date.UTC(2026, 11, 23, 15);
const DAY = 86400000;
const iso = (d) => new Date(NOW + d * DAY).toISOString();
const base = { hasAccess: true, stepsDone: true, hasBookings: false, trialEndsAt: null, since: iso(-10) };
const first = (over) => forYouOrder({ ...base, ...over }, NOW)[0] ?? null;

check('sem agendamentos: Agenda Lotada; com agendamentos: LashBox', [first({}), first({ hasBookings: true })], ['agenda-lotada', 'lashbox']);
check('sem acesso: não aparece', first({ hasAccess: false }), null);
check('assinante sem terminar os passos: só a partir do 3º dia', [first({ stepsDone: false, since: iso(-2.9) }), first({ stepsDone: false, since: iso(-3) })], [null, 'agenda-lotada']);
check('teste grátis: só com os passos prontos', [first({ trialEndsAt: iso(5), stepsDone: false }), first({ trialEndsAt: iso(5) })], [null, 'agenda-lotada']);
check('teste grátis: some nos 2 últimos dias', [first({ trialEndsAt: iso(2.1) }), first({ trialEndsAt: iso(2) }), first({ trialEndsAt: iso(-1) })], ['agenda-lotada', null, null]);

const order = forYouOrder(base, NOW);
let mem = parseForYouMemory(null);
const seen = [];
for (let t = NOW, i = 0; i < 4; i++, t += 14 * DAY) {
  const k = nextForYou(order, mem, t);
  seen.push(k);
  mem = rememberForYou(order, mem, k, t);
  if (nextForYou(order, mem, t + 13.9 * DAY) !== null) seen.push('voltou cedo');
}
check('dispensou: descansa 14 dias, volta com outro e recomeça depois dos 3', seen, ['agenda-lotada', 'lashbox', 'manual-lash', 'agenda-lotada']);
check('memória estragada no aparelho: começa do zero', [parseForYouMemory('{x'), parseForYouMemory('{"at":"a"}')], [{ at: 0, seen: [] }, { at: 0, seen: [] }]);

check('todo produto tem 3 telas que existem e 3 benefícios', FOR_YOU_PRODUCTS.every((p) => p.shots.length === 3 && p.benefits.length === 3 && p.shots.every((s) => existsSync(new URL(`../public${s.src}`, import.meta.url)))));
check('só aparece produto marcado como no ar', FOR_YOU_AVAILABLE.map((p) => p.key), FOR_YOU_PRODUCTS.filter((p) => p.available === true).map((p) => p.key));
check('link marca de onde veio', [forYouUrl(FOR_YOU_PRODUCTS[0]).endsWith('utm_campaign=para-voce'), forYouUrl(FOR_YOU_PRODUCTS[0], 'inicio').endsWith('utm_campaign=inicio')], [true, true]);
check('sem termos de saúde', /anamnese|sa[úu]de|alergi|gestant|gravid|medicament|doen[çc]a/i.test(JSON.stringify(FOR_YOU_PRODUCTS)), false);

console.log(failures ? `\n${failures} caso(s) falharam.` : '\nTodos os casos passaram.');
process.exit(failures ? 1 : 0);
