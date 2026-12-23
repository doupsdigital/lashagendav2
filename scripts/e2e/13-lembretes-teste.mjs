// 13 — Lembretes do teste grátis (rotina diária). Os envios só são conferidos com o e-mail falso
// (`ctx.emails`/`ctx.mail`: RESEND_API_BASE apontando para um servidor local); sem ele, testa só o bloqueio.
import { suite, check, note, http, db, newIp, webhook, orderId, PRODUCT, remember, uniqueName, manifest, Jar } from './lib.mjs';

const DAY = 86400e3;
const PATH = '/api/cron/trial-reminders';

export default async function run(ctx) {
  suite('13 Lembretes do teste');
  check('sem senha → 401', (await http('GET', PATH, {})).status === 401);
  check('senha errada → 401', (await http('GET', PATH, { headers: { authorization: 'Bearer errada' } })).status === 401);
  const secret = process.env.E2E_CRON_SECRET;
  if (!secret || !ctx.emails) return note('lembretes', 'sem e-mail falso ou E2E_CRON_SECRET: envios não testados');
  const outsiders = (await db.get('studios', 'plan_status=eq.trial&select=id,slug,trial_started_at')).filter((s) => !manifest.studios.includes(s.id));
  if (outsiders.some((s) => Date.now() - Date.parse(s.trial_started_at) > 0.9 * DAY)) return note('lembretes', 'não executado: marcaria testes de fora desta bateria');

  let n = Math.floor(Math.random() * 9e6);
  const mk = async (first) => {
    const jar = new Jar();
    const p = await http('POST', '/api/preview/create', { jar, ip: newIp(), body: { name: uniqueName(first), origin: { utm_source: 'meta', utm_content: '03-avisos', fbclid: 'IwAR_lembrete' } } });
    const [row] = await db.get('studios', `slug=eq.${p.json.slug}&select=id,slug,preview_code`);
    remember('studios', row.id);
    const email = `${row.slug}@example.com`;
    const r = await http('POST', '/api/preview/start-trial', { jar, ip: newIp(), body: { email, whatsapp: `119${20_000_000 + (n += 1)}` } });
    if (!r.json?.success) throw new Error(`teste não começou: ${r.json?.code}`);
    return { ...row, email };
  };
  const age = (S, d) => db.patch('studios', `id=eq.${S.id}`, { trial_started_at: new Date(Date.now() - d * DAY).toISOString(), paid_until: new Date(Date.now() + (7 - d) * DAY).toISOString() });
  const [A, B, C, D, E] = await Promise.all(['Novo', 'Segundo', 'Pagou', 'Acabou', 'Outra'].map(mk));
  const cron = () => http('GET', PATH, { headers: { authorization: `Bearer ${secret}` } });
  const got = (S) => ctx.emails.filter((m) => m.to[0] === S.email && !/começou/.test(m.subject));
  const pay = (S) => webhook('purchase_approved', { id: orderId('compra'), product: { id: PRODUCT.mensal }, customer: { name: 'Ana', email: S.email }, sck: S.preview_code, paidAt: new Date().toISOString() });

  // C pagou; D já acabou; E pagou por outra prévia com o mesmo e-mail
  await Promise.all([age(B, 1.2), age(C, 1.2), age(D, 7.1), age(E, 1.2)]);
  await pay(C);
  const other = await mk('Gemea');
  await pay({ ...other, email: E.email });
  const mailsC = got(C).length;

  ctx.mail.fail = true;
  const bad = await cron();
  ctx.mail.fail = false;
  const [b0] = await db.get('studios', `id=eq.${B.id}&select=trial_reminder_sent`);
  check('envio falhou: volta atrás para tentar de novo', bad.json?.failed === 1 && b0.trial_reminder_sent === 0, `${JSON.stringify(bad.json)} ${b0.trial_reminder_sent}`);

  const [r1, r2] = await Promise.all([cron(), cron()]);
  check('duas rotinas juntas: só um e-mail', r1.json?.sent + r2.json?.sent === 1 && got(B).length === 1, JSON.stringify([r1.json, r2.json]));
  check('dia 2: leva ao app', got(B)[0]?.text.includes('/a/') && !got(B)[0]?.text.includes('sck='));
  check('começou hoje: nada ainda', got(A).length === 0);
  check('quem pagou não recebe lembrete', got(C).length === mailsC);
  check('teste acabado não recebe', got(D).length === 0);
  check('pagou por outra prévia com o mesmo e-mail: não recebe', !got(E).some((m) => /agendamentos|acaba/.test(m.subject)));

  await age(B, 4.5); await cron();
  check('dia 5: segundo lembrete', got(B).length === 2 && /acaba em/.test(got(B)[1].subject), got(B).map((m) => m.subject).join(' | '));
  await age(B, 6.3); await cron(); await cron();
  check('último dia: terceiro, uma vez só', got(B).length === 3 && /acabando/.test(got(B)[2].subject), got(B).map((m) => m.subject).join(' | '));
  if (process.env.NEXT_PUBLIC_CAKTO_CHECKOUT_MENSAL) check('dia 5 e último: checkout com o código dela', got(B).slice(1).every((m) => m.text.includes(`sck=${B.preview_code}`)));
  if (process.env.NEXT_PUBLIC_CAKTO_CHECKOUT_MENSAL) check('dia 5 e último: checkout leva o anúncio de onde ela veio', got(B).slice(1).every((m) => m.text.includes('utm_content=03-avisos') && m.text.includes('fbclid=IwAR_lembrete') && m.html.includes('utm_content=03-avisos')));
}
