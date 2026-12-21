// 10 — Acesso vencido (folga de 3 dias), liberação manual, prévia vencida e rotinas diárias (crons).
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { suite, check, note, http, db, newIp, buyStudio, setHours, setRules, STD_HOURS, services, spDate, spWeekday, spInstant, webhook, orderId, PRODUCT, manifest, remember, adminLogin, signedSession } from './lib.mjs';

const DAY = 86400e3;

export default async function run(ctx) {
  suite('10 Acesso vencido e rotinas');
  const L = await buyStudio('Vencida');
  await setHours(L, STD_HOURS);
  await setRules(L, { booking_mode: 'auto', min_notice_minutes: 0 });
  const [svc] = await services(L);
  const day = (() => { for (let i = 3; i < 12; i++) { const w = spWeekday(spDate(i)); if (w >= 1 && w <= 5) return spDate(i); } })();
  const avail = () => http('GET', `/api/scheduling/availability?slug=${L.slug}&service_id=${svc.id}&date=${day}`, { ip: newIp() });
  const write = () => http('POST', '/api/professional/clients', { jar: L.jar, ip: newIp(), body: { slug: L.slug, name: `Teste ${Date.now()}` } });
  const setPaid = (msAgo) => db.patch('studios', `id=eq.${L.id}`, { paid_until: new Date(Date.now() - msAgo).toISOString() });

  // ---- dentro da folga
  await setPaid(2 * DAY);
  check('venceu há 2 dias (folga de 3): catálogo continua agendando', (await avail()).json?.slots?.length > 0);
  check('venceu há 2 dias: app continua salvando', (await write()).status === 200);

  // ---- passou da folga
  await setPaid(4 * DAY);
  const av = await avail();
  check('venceu há 4 dias: catálogo para de agendar', av.status === 400, String(av.status));
  const bk = await http('POST', '/api/scheduling/book', { ip: newIp(), body: { slug: L.slug, items: [{ service_id: svc.id }], starts_at: spInstant(day, '09:00'), client_name: 'Depois', client_whatsapp: '11981230101' } });
  check('venceu há 4 dias: agendar forçando pela API é recusado', bk.status === 400, String(bk.status));
  const w = await write();
  check('venceu há 4 dias: o app não salva (aviso "acesso vencido")', w.status === 403 && w.json?.code === 'access_lapsed', `${w.status} ${w.json?.code}`);
  const writes = {
    'horários': () => http('PUT', '/api/professional/business-hours', { jar: L.jar, ip: newIp(), body: { slug: L.slug, hours: STD_HOURS } }),
    'bloqueio': () => http('POST', '/api/professional/schedule-blocks', { jar: L.jar, ip: newIp(), body: { slug: L.slug, start_date: spDate(5), end_date: spDate(5), all_day: true } }),
    'agendamento manual': () => http('POST', '/api/professional/appointments', { jar: L.jar, ip: newIp(), body: { slug: L.slug, items: [{ service_id: svc.id }], starts_at: spInstant(day, '13:00'), client_name: 'X Y', client_whatsapp: '11981230102' } }),
    'Meu negócio': () => http('PUT', '/api/professional/business', { jar: L.jar, ip: newIp(), body: { slug: L.slug, owner_name: 'X', studio_name: 'Y', whatsapp: '(11) 98888-0000', instagram: '', address: '', maps_url: '' } }),
    'regras de agendamento': () => http('PUT', '/api/professional/booking-rules', { jar: L.jar, ip: newIp(), body: { slug: L.slug, booking_mode: 'auto', whatsapp_button_enabled: true, min_notice_minutes: 0, booking_window_days: 60, cancellation_notice_hours: 24, post_booking_message: '' } }),
    'pausar agenda': () => http('PUT', '/api/professional/agenda-pause', { jar: L.jar, ip: newIp(), body: { slug: L.slug, paused: true } }),
    'trocar link': () => http('POST', '/api/professional/slug', { jar: L.jar, ip: newIp(), body: { slug: L.slug, new_slug: `${L.slug}-x`, confirm: true } }),
  };
  const lapsedOpen = [];
  for (const [label, p] of Object.entries(writes)) {
    const r = await p();
    if (r.status === 200) lapsedOpen.push(label);
    else check(`venceu há 4 dias: "${label}" bloqueado`, r.status === 403 || r.status === 400, `${r.status} ${r.json?.code || r.json?.message || ''}`);
  }
  if (lapsedOpen.length) {
    note('vencido: rotas que ainda salvam', `${lapsedOpen.join(', ')} — continuam funcionando com o acesso vencido (não ficam visíveis para a cliente, mas fogem da regra "vencido não salva")`);
    // desfaz o que mudou
    await db.patch('studios', `id=eq.${L.id}`, { agenda_paused: false, slug: L.slug });
    L.jar.set('sm_pro_session', signedSession(L.slug));
  }
  const app = await http('GET', `/app/${L.slug}/agenda`, { jar: L.jar });
  check('venceu: o app ainda abre (para ela ver o aviso e renovar)', app.status === 200 && app.text.includes('Abrir menu'));
  const cat = await http('GET', `/c/${L.slug}`, {});
  check('venceu: o catálogo público abre sem erro', cat.status === 200, String(cat.status));

  // ---- liberação manual do admin
  const adm = await adminLogin();
  await http('PATCH', '/api/admin/catalog-actions', { jar: adm, ip: newIp(), body: { id: L.id, manual_plan: true } });
  check('liberação manual do admin: volta a agendar mesmo vencido', (await avail()).json?.slots?.length > 0);
  await http('PATCH', '/api/admin/catalog-actions', { jar: adm, ip: newIp(), body: { id: L.id, manual_plan: false } });

  // ---- renovação religa
  const ren = await webhook('subscription_renewed', { id: orderId('renova'), product: { id: PRODUCT.mensal }, customer: { email: `${L.slug}@example.com` }, sck: L.previewCode, paidAt: new Date().toISOString() });
  const [rn] = await db.get('studios', `id=eq.${L.id}&select=paid_until,plan_status`);
  check('renovação na Cakto: acesso volta (+1 mês a partir de hoje)', ren.json?.ok && Date.parse(rn.paid_until) > Date.now() + 25 * DAY && (await avail()).json?.slots?.length > 0, `${ren.json?.message} ${rn.paid_until}`);

  // ---- prévia vencida
  const pv = await http('POST', '/api/preview/create', { ip: newIp(), body: { name: `E2E Vencpre ${Date.now().toString(36).replace(/\d/g, 'z')} Ana` } });
  const [pr] = await db.get('studios', `slug=eq.${pv.json.slug}&select=id,preview_code`);
  remember('studios', pr.id);
  await db.patch('studios', `id=eq.${pr.id}`, { preview_expires_at: new Date(Date.now() - 60e3).toISOString() });
  const pcat = await http('GET', `/c/${pv.json.slug}`, {});
  check('prévia vencida: catálogo abre mostrando que venceu (sem erro)', pcat.status === 200, String(pcat.status));
  const [psvc] = await db.get('services', `studio_id=eq.${pr.id}&select=id&limit=1`);
  check('prévia vencida: agenda de demonstração fechada', (await http('GET', `/api/scheduling/availability?slug=${pv.json.slug}&service_id=${psvc.id}&date=${day}`, { ip: newIp() })).status === 400);
  const late = await webhook('purchase_approved', { id: orderId('tarde'), product: { id: PRODUCT.mensal }, customer: { name: 'Ana', email: `${pv.json.slug}@example.com` }, sck: pr.preview_code, paidAt: new Date().toISOString() });
  const [pa] = await db.get('studios', `id=eq.${pr.id}&select=plan_status,paid_until`);
  check('prévia vencida mas ainda não apagada: compra com o código ativa a mesma prévia', late.json?.ok && pa.plan_status === 'active', `${late.json?.message} ${pa.plan_status}`);

  // ---- rotinas diárias (crons)
  const cronSecretFile = process.env.E2E_CRON_SECRET_FILE;
  const secret = process.env.E2E_CRON_SECRET || (cronSecretFile && existsSync(cronSecretFile) ? readFileSync(cronSecretFile, 'utf8').trim() : '');
  for (const path of ['/api/cron/cleanup-previews', '/api/cron/cleanup-rate-limits']) {
    check(`rotina ${path}: sem senha → 401`, (await http('GET', path, {})).status === 401);
    check(`rotina ${path}: senha errada → 401`, (await http('GET', path, { headers: { authorization: 'Bearer errada' } })).status === 401);
  }
  if (!secret) { note('rotinas', 'senha do cron do teste não informada (E2E_CRON_SECRET) — só o bloqueio foi testado'); return; }
  // segurança: só roda a limpeza se ela não for atingir nada fora dos dados do teste
  const mine = new Set(manifest.studios);
  const now = new Date().toISOString();
  const cut = new Date(Date.now() - 3 * DAY).toISOString();
  const victims = [
    ...(await db.get('studios', `plan_status=eq.preview&manual_plan=eq.false&preview_expires_at=lt.${now}&select=id,slug`)),
    ...(await db.get('studios', `plan_status=eq.active&manual_plan=eq.false&paid_until=lt.${cut}&select=id,slug`)),
  ];
  const outsiders = victims.filter((v) => !mine.has(v.id));
  if (outsiders.length) { note('rotinas', `limpeza NÃO executada: atingiria ${outsiders.length} estúdio(s) fora do teste`); return; }
  // cenário: 1 prévia vencida (apagar), 1 prévia válida (manter), 1 ativo vencido (suspender)
  const mk = async (tag) => {
    const r = await http('POST', '/api/preview/create', { ip: newIp(), body: { name: `E2E ${tag} ${Date.now().toString(36).replace(/\d/g, 'k')} Bia` } });
    const [row] = await db.get('studios', `slug=eq.${r.json.slug}&select=id`);
    remember('studios', row.id);
    return row.id;
  };
  const expiredId = await mk('Expira');
  const validId = await mk('Valida');
  await db.patch('studios', `id=eq.${expiredId}`, { preview_expires_at: new Date(Date.now() - 60e3).toISOString() });
  await setPaid(5 * DAY);
  const cr = await http('GET', '/api/cron/cleanup-previews', { headers: { authorization: `Bearer ${secret}` } });
  check('limpeza: responde ok com a senha certa', cr.status === 200 && cr.json?.success, JSON.stringify(cr.json));
  check('limpeza: prévia vencida apagada (serviços juntos)', (await db.count('studios', `id=eq.${expiredId}`)) === 0 && (await db.count('services', `studio_id=eq.${expiredId}`)) === 0);
  check('limpeza: prévia ainda válida mantida', (await db.count('studios', `id=eq.${validId}`)) === 1);
  const [sus] = await db.get('studios', `id=eq.${L.id}&select=plan_status`);
  check('limpeza: estúdio vencido há mais de 3 dias marcado como suspenso', sus.plan_status === 'suspended');
  const keep = manifest.keep ? (await db.get('studios', `id=eq.${manifest.keep}&select=plan_status`))[0] : null;
  if (keep) check('limpeza: o estúdio cheio (em dia) não foi afetado', keep.plan_status === 'active');
  const rl = await http('GET', '/api/cron/cleanup-rate-limits', { headers: { authorization: `Bearer ${secret}` } });
  check('limpeza dos limites de tentativas: ok', rl.status === 200, `${rl.status} ${JSON.stringify(rl.json)}`);
  // renova para não deixar lixo de estado
  await db.patch('studios', `id=eq.${L.id}`, { paid_until: new Date(Date.now() + 30 * DAY).toISOString(), plan_status: 'active' });
  void join;
}
