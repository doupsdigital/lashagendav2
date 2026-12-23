// Testes do teste grátis (2026-12-23) — `node scripts/test-trial-rules.mjs`.
import { TRIAL_DAYS, cleanTrialPhone, trialDeleteAt, trialDaysLeft, trialDaysLeftLabel, trialEndsAt, trialReminderDue, trialSaleNote } from '../src/lib/trial-rules.ts';
import { photoPathsIn, planPhotoCleanup } from '../src/lib/trial-photos.ts';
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

// Lembretes: simula a rotina diária às 10h (em qualquer minuto da hora) para testes começados em toda hora do dia.
const H = 3600e3;
let wrong = [];
for (let startH = 0; startH < 24; startH += 0.25) for (const jitter of [0, 0.5, 0.98]) for (const odd of [false, true]) {
  const start = NOW + startH * H;
  const got = [];
  let last = 0;
  for (let d = 0; d < 10; d++) {
    const run = NOW - 5 * H + d * DAY + (odd && d % 2 ? 0 : jitter) * H;
    if (run < start) continue;
    const s = trialReminderDue({ startedAt: iso(start), endsAt: trialEndsAt(start), lastSent: last }, run);
    if (s) { got.push([s, (start + 7 * DAY - run) / H]); last = s; }
  }
  const ok = got.map((g) => g[0]).join() === '1,2,3' && got[2][1] > 0 && got[2][1] <= 25 && got[1][1] > 48 && got[0][1] > 96;
  if (!ok) wrong.push([startH, jitter, odd, got]);
}
check('lembretes: sempre os 3, uma vez cada, o último com o teste ainda valendo', wrong.slice(0, 3), []);
const at = (elapsed, lastSent) => trialReminderDue({ startedAt: iso(NOW - elapsed * DAY), endsAt: iso(NOW - elapsed * DAY + 7 * DAY), lastSent }, NOW);
check('lembretes: não repete; rotina que falhou manda só o mais recente; acabou não manda', [at(2, 1), at(4.5, 2), at(6.5, 0), at(7.1, 2), at(0.2, 0)], [0, 0, 3, 0, 0]);
check('lembretes: sem data não manda', trialReminderDue({ startedAt: null, endsAt: null, lastSent: 0 }, NOW), 0);

// Limpeza
check('apagar: 30 dias depois do fim', trialDeleteAt(iso(NOW - 23 * DAY), NOW), iso(NOW + 7 * DAY));
check('apagar: aviso atrasado ainda dá 7 dias', trialDeleteAt(iso(NOW - 60 * DAY), NOW), iso(NOW + 7 * DAY));
const U = 'https://x.supabase.co/storage/v1/object/public/catalog-assets/';
check('fotos: acha em qualquer campo, sem repetir', photoPathsIn([{ avatar_url: U + 'ana/1.webp', cover_media_url: null }, [{ image_url: U + 'ana/2.webp?v=1', extra_photos: [U + 'ana/1.webp', 'https://outro.com/z.png'] }]]), ['ana/1.webp', 'ana/2.webp']);
check('fotos: usadas e soltas da pasta', planPhotoCleanup({ slug: 'ana', own: ['antigo/9.webp', 'ana/1.webp'], folder: ['ana/1.webp', 'ana/solta.webp'], others: new Set(['anabela/5.webp']) }), ['antigo/9.webp', 'ana/1.webp', 'ana/solta.webp']);
check('fotos: pasta com foto de outra pessoa: só as dela', planPhotoCleanup({ slug: 'ana', own: ['ana/1.webp'], folder: ['ana/1.webp', 'ana/dela.webp', 'ana/duvida.webp'], others: new Set(['ana/dela.webp']) }), ['ana/1.webp']);
check('fotos: aponta para a foto de outra pessoa: não apaga', planPhotoCleanup({ slug: 'ana', own: ['bia/1.webp'], folder: [], others: new Set(['bia/1.webp']) }), []);

console.log(failures ? `\n${failures} caso(s) falharam.` : '\nTodos os casos passaram.');
process.exit(failures ? 1 : 0);
