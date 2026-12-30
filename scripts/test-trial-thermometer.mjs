// Termômetro do teste grátis (2026-12-29) — `node scripts/test-trial-thermometer.mjs`.
import { trialThermometer } from '../src/lib/trial-thermometer.ts';
import { trialThermometerMessage } from '../src/lib/telegram-messages.ts';

let failures = 0;
function check(name, ok) {
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}`);
  if (!ok) failures += 1;
}
const HEALTH = /anamnese|sa[úu]de|alergi|gestant|gravid|medicament|doen[çc]a|cl[íi]nic|prontu[áa]rio/i;

const base = {
  startedAt: '2026-12-28T22:00:00Z', // 28/12 19h em São Paulo
  visitDays: ['2026-12-28'],
  hasPassword: false, coverChanged: false, photoChanged: false, servicesEdited: false,
  hoursSaved: false, shared: false, catalogBookings: 0, ownRecords: 0,
};

check('só abriu = fria', trialThermometer(base).level === 'fria');
check('mexeu na capa = morna', trialThermometer({ ...base, coverChanged: true }).level === 'morna');
const back = trialThermometer({ ...base, visitDays: ['2026-12-28', '2026-12-30'] });
check('só voltou ao app, sem mexer = fria', back.level === 'fria' && back.returnDays === 1 && back.signals.includes('voltou 1 dia'));
check('voltou + senha + compartilhou, sem mexer = fria', trialThermometer({ ...base, visitDays: ['2026-12-29', '2026-12-30'], hasPassword: true, shared: true }).level === 'fria');
check('horários sem mexer no catálogo = fria', trialThermometer({ ...base, hoursSaved: true }).level === 'fria');
check('mesmo dia repetido não conta como volta', trialThermometer({ ...base, visitDays: ['2026-12-28', '2026-12-28'] }).returnDays === 0);
check('agendamento pelo catálogo = quente', trialThermometer({ ...base, catalogBookings: 2 }).level === 'quente');
check('serviços + capa + horários = quente (5 pontos)', trialThermometer({ ...base, servicesEdited: true, coverChanged: true, hoursSaved: true }).level === 'quente');
check('só serviços = morna', trialThermometer({ ...base, servicesEdited: true }).level === 'morna');
const raulash = trialThermometer({ ...base, servicesEdited: true, coverChanged: true, hoursSaved: true, shared: true, hasPassword: true });
check('raulash (capa, serviços, horários, senha, compartilhou) = quente, 7 pontos', raulash.level === 'quente' && raulash.score === 7);
check('volta de madrugada conta pelo dia de São Paulo', trialThermometer({ ...base, startedAt: '2026-12-29T02:30:00Z', visitDays: ['2026-12-28'] }).returnDays === 0);

const AT = new Date('2026-12-30T23:00:00Z');
const msg = trialThermometerMessage({
  at: AT,
  nowMs: AT.getTime(),
  live: [
    { slug: 'ana', level: 'quente', signals: ['voltou 1 dia', 'capa'], hasPassword: true, endsAt: '2027-01-04T22:00:00Z' },
    { slug: 'bia', level: 'fria', signals: [], hasPassword: false, endsAt: '2026-12-31T20:00:00Z' },
    { slug: 'cris', level: 'morna', signals: ['serviços'], hasPassword: true, endsAt: '2027-01-03T10:00:00Z' },
  ],
  ended: [{ slug: 'duda', level: 'quente', paid: true }],
});
check('resumo: contagem por cor', msg.includes('3 em teste: 🔥 1 quentes · 🙂 1 mornas · 🧊 1 frias'));
check('resumo: sinais e data do fim', msg.includes('• ana — voltou 1 dia, capa (até 04/01)'));
check('resumo: termina amanhã', msg.includes('⏰ Terminam até amanhã: bia 🧊'));
check('resumo: frias sem senha para o WhatsApp', msg.includes('💬 Frias sem senha') && msg.includes(': bia'));
check('resumo: quem terminou e se assinou', msg.includes('• duda 🔥 → ✅ assinou'));
check('resumo vazio', trialThermometerMessage({ at: AT, live: [], ended: [] }).includes('Ninguém em teste agora.'));
check('resumo: sem termos de saúde', !HEALTH.test(msg));

console.log(failures ? `\n${failures} caso(s) falharam.` : '\nTodos os casos passaram.');
process.exit(failures ? 1 : 0);
