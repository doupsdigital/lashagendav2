// 14 — Limpeza dos testes grátis não assinados: aviso por e-mail, exclusão 30 dias depois do fim, travas.
// Só roda com o e-mail falso (`ctx.emails`/`ctx.mail`) e se nada de fora da bateria puder ser atingido.
import { suite, check, note, http, db, auth, newIp, webhook, orderId, PRODUCT, remember, uniqueName, manifest, Jar } from './lib.mjs';

const DAY = 86400e3;
const iso = (d) => new Date(Date.now() + d * DAY).toISOString();
const SUPA = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const H = { apikey: KEY, Authorization: `Bearer ${KEY}` };
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const put = async (path) => {
  const r = await fetch(`${SUPA}/storage/v1/object/catalog-assets/${path}`, { method: 'POST', headers: { ...H, 'content-type': 'image/png' }, body: png });
  if (!r.ok) throw new Error(`storage ${r.status}`);
  return `${SUPA}/storage/v1/object/public/catalog-assets/${path}`;
};
const files = async (folder) => {
  const r = await fetch(`${SUPA}/storage/v1/object/list/catalog-assets`, { method: 'POST', headers: { ...H, 'content-type': 'application/json' }, body: JSON.stringify({ prefix: folder, limit: 100 }) });
  return (await r.json()).map((f) => f.name).sort();
};

export default async function run(ctx) {
  suite('14 Limpeza dos testes');
  const secret = process.env.E2E_CRON_SECRET;
  if (!secret || !ctx.emails) return note('limpeza', 'sem e-mail falso ou E2E_CRON_SECRET: não testada');
  const mine = (s) => manifest.studios.includes(s.id);
  const [oldTrials, oldPreviews, oldActive, liveTrials] = await Promise.all([
    db.get('studios', `plan_status=eq.trial&paid_until=lt.${iso(-20)}&select=id`),
    db.get('studios', `plan_status=eq.preview&manual_plan=eq.false&preview_expires_at=lt.${iso(0)}&select=id`),
    db.get('studios', `plan_status=eq.active&manual_plan=eq.false&paid_until=lt.${iso(-3)}&select=id`),
    db.get('studios', `plan_status=eq.trial&trial_started_at=lt.${iso(-0.9)}&paid_until=gt.${iso(0)}&select=id`),
  ]);
  const outsiders = [...oldTrials, ...oldPreviews, ...oldActive, ...liveTrials].filter((s) => !mine(s));
  if (outsiders.length) return note('limpeza', `NÃO executada: atingiria ${outsiders.length} estúdio(s) fora do teste`);

  let n = Math.floor(Math.random() * 9e6);
  const mk = async (first) => {
    const jar = new Jar();
    const p = await http('POST', '/api/preview/create', { jar, ip: newIp(), body: { name: uniqueName(first) } });
    const [row] = await db.get('studios', `slug=eq.${p.json.slug}&select=id,slug,preview_code`);
    remember('studios', row.id);
    const email = `${row.slug}@example.com`;
    const r = await http('POST', '/api/preview/start-trial', { jar, ip: newIp(), body: { email, whatsapp: `119${30_000_000 + (n += 1)}` } });
    if (!r.json?.success) throw new Error(`teste não começou: ${r.json?.code}`);
    return { ...row, email };
  };
  const ended = (S, d, extra = {}) => db.patch('studios', `id=eq.${S.id}`, { trial_started_at: iso(-d - 7), paid_until: iso(-d), ...extra });
  const read = async (S) => (await db.get('studios', `id=eq.${S.id}&select=plan_status,trial_delete_at`))[0];
  const call = (path) => http('GET', path, { headers: { authorization: `Bearer ${secret}` } });
  const warn = () => call('/api/cron/trial-reminders');
  const clean = () => call('/api/cron/cleanup-previews');
  const warned = (S) => ctx.emails.filter((m) => m.to[0] === S.email && /será apagado/.test(m.subject));
  const pay = (S) => webhook('purchase_approved', { id: orderId('compra'), product: { id: PRODUCT.mensal }, customer: { name: 'Ana', email: S.email }, sck: S.preview_code, paidAt: new Date().toISOString() });

  const [A, Recent, Paid, Manual, Late, Other] = await Promise.all(['Apaga', 'Recente', 'Paga', 'Manual', 'Atraso', 'Vizinha'].map(mk));
  await Promise.all([ended(A, 23.5), ended(Recent, 20), ended(Paid, 23.5), ended(Manual, 23.5), ended(Late, 60)]);

  // ---- sem aviso, nada é apagado
  const c0 = await clean();
  check('acabou há 60 dias, mas sem aviso: não apaga', c0.json?.deletedTrials === 0 && Boolean(await read(Late)), JSON.stringify(c0.json));

  // ---- aviso
  ctx.mail.fail = true;
  await warn();
  ctx.mail.fail = false;
  check('aviso que falhou não marca a data', (await read(A)).trial_delete_at === null);
  await warn();
  await warn();
  const a1 = await read(A);
  const daysTo = (s) => (Date.parse(s) - Date.now()) / DAY;
  check('avisa uma vez só, com a data de 30 dias depois do fim', warned(A).length === 1 && Math.abs(daysTo(a1.trial_delete_at) - 7) < 0.1, `${warned(A).length} ${a1.trial_delete_at}`);
  check('acabou há 20 dias: ainda não avisa', warned(Recent).length === 0);
  check('aviso atrasado: ganha 7 dias', Math.abs(daysTo((await read(Late)).trial_delete_at) - 7) < 0.1);
  await clean();
  check('avisada, mas antes do dia: não apaga', Boolean(await read(A)));

  // ---- fotos, cliente, agendamento e login
  const [svc] = await db.get('services', `studio_id=eq.${A.id}&select=id&limit=1`);
  const own = await put(`${A.slug}/e2e-usada.png`);
  await put(`${A.slug}/e2e-solta.png`);
  const alheia = await put(`${Other.slug}/e2e-alheia.png`);
  await db.patch('studios', `id=eq.${A.id}`, { avatar_url: own, cover_media_url: alheia });
  await db.patch('services', `id=eq.${svc.id}`, { image_url: own });
  await db.patch('studios', `id=eq.${Other.id}`, { avatar_url: alheia });
  const pasta = await put(`${Late.slug}/e2e-da-vizinha.png`); // foto da vizinha na pasta de quem vai sair
  await put(`${Late.slug}/e2e-duvida.png`);
  const [osvc] = await db.get('services', `studio_id=eq.${Other.id}&select=id&limit=1`);
  await db.patch('services', `id=eq.${osvc.id}`, { extra_photos: [pasta] });
  const [cli] = await db.insert('clients', [{ studio_id: A.id, name: 'Cliente', whatsapp: '5511999990001' }]);
  await db.insert('appointments', [{ studio_id: A.id, client_id: cli.id, starts_at: iso(1), ends_at: iso(1.05) }]);
  const u = await fetch(`${SUPA}/auth/v1/admin/users`, { method: 'POST', headers: { ...H, 'content-type': 'application/json' }, body: JSON.stringify({ email: A.email, password: `x${Date.now()}Aa!`, email_confirm: true }) });
  const user = await u.json();
  remember('authUsers', user.id);
  await db.patch('studios', `id=eq.${A.id}`, { auth_user_id: user.id });

  // ---- chegou o dia
  const past = { trial_delete_at: iso(-0.01) };
  await Promise.all([ended(A, 30.1, past), ended(Paid, 30.1, past), ended(Manual, 30.1, { ...past, manual_plan: true }), ended(Late, 67, past)]);
  await pay(Paid);
  const before = await db.count('cakto_events', 'event=eq.trial_deleted');
  const [c1, c2] = await Promise.all([clean(), clean()]);
  check('duas rotinas juntas: apaga os 2 devidos, uma vez', c1.json?.deletedTrials + c2.json?.deletedTrials === 2, JSON.stringify([c1.json, c2.json]));
  check('estúdio, serviços, clientes e agendamentos saem', !(await read(A)) && (await db.count('services', `studio_id=eq.${A.id}`)) + (await db.count('clients', `studio_id=eq.${A.id}`)) + (await db.count('appointments', `studio_id=eq.${A.id}`)) === 0);
  check('fotos usadas e soltas saem', (await files(A.slug)).length === 0, (await files(A.slug)).join());
  check('foto de outra pessoa citada por ela: fica', (await files(Other.slug)).includes('e2e-alheia.png'));
  check('pasta com foto de outra pessoa: nada solto é apagado', (await files(Late.slug)).join() === 'e2e-da-vizinha.png,e2e-duvida.png', (await files(Late.slug)).join());
  check('login sai junto', (await fetch(`${SUPA}/auth/v1/admin/users/${user.id}`, { headers: H })).status === 404);
  check('quem pagou depois do aviso: fica', (await read(Paid))?.plan_status === 'active');
  const m = await read(Manual);
  check('liberada à mão: fica, e o aviso antigo deixa de valer', m && m.trial_delete_at === null);
  check('teste recente fica', Boolean(await read(Recent)));
  check('conta os apagados, sem dado da pessoa', (await db.count('cakto_events', 'event=eq.trial_deleted')) === before + 2 && (await db.get('cakto_events', 'event=eq.trial_deleted&select=slug,payload&order=received_at.desc&limit=2')).every((e) => !e.slug && !e.payload));

  // devolve o banco e o storage como estavam
  const mineEvents = await db.get('cakto_events', 'event=eq.trial_deleted&select=id&order=received_at.desc&limit=2');
  await db.del('cakto_events', `id=in.(${mineEvents.map((e) => e.id).join(',')})`);
  await auth.deleteUser(user.id);
  const left = [...(await files(Other.slug)).map((f) => `${Other.slug}/${f}`), ...(await files(Late.slug)).map((f) => `${Late.slug}/${f}`)];
  await fetch(`${SUPA}/storage/v1/object/catalog-assets`, { method: 'DELETE', headers: { ...H, 'content-type': 'application/json' }, body: JSON.stringify({ prefixes: left }) });
}
