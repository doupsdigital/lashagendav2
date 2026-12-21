// 04 — Agendamento pela cliente: horários livres (conferidos com conta independente),
// agendar (auto/aprovação), entradas inválidas, mesma cliente, página do agendamento, .ics, cancelar.
import { suite, check, note, http, db, newIp, buyStudio, setHours, setRules, STD_HOURS, services, spDate, spWeekday, spInstant, adminLogin } from './lib.mjs';

// ---------- conta independente dos horários livres (não usa o código do app)
const MIN = 60e3;
function expectedSlots({ date, duration, hours, blocks = [], busy = [], minNotice = 0, windowDays = 60, now = Date.now() }) {
  const today = spDate(0);
  const last = spDate(windowDays);
  if (date < today || date > last) return [];
  const wd = spWeekday(date);
  const ranges = hours.filter((h) => h.weekday === wd);
  const dayBlocks = blocks.filter((b) => date >= b.start_date && date <= b.end_date);
  if (dayBlocks.some((b) => b.all_day)) return [];
  const busyIv = [
    ...dayBlocks.map((b) => [Date.parse(spInstant(date, b.start_time.slice(0, 5))), Date.parse(spInstant(date, b.end_time.slice(0, 5)))]),
    ...busy.map((b) => [Date.parse(b.starts_at), Date.parse(b.ends_at)]),
  ];
  const earliest = now + minNotice * MIN;
  const out = [];
  for (const r of ranges) {
    const end = Date.parse(spInstant(date, r.end_time.slice(0, 5)));
    for (let t = Date.parse(spInstant(date, r.start_time.slice(0, 5))); t + duration * MIN <= end; t += 30 * MIN) {
      if (t < earliest) continue;
      if (busyIv.some(([s, e]) => t < e && t + duration * MIN > s)) continue;
      out.push(new Date(t).toISOString());
    }
  }
  return out.sort();
}
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

export default async function run(ctx) {
  suite('04 Agendamento pela cliente');
  const D = await buyStudio('Cliente');
  ctx.D = D;
  await setHours(D, STD_HOURS);
  const rules = { booking_mode: 'auto', min_notice_minutes: 120, booking_window_days: 30, cancellation_notice_hours: 24 };
  check('preparo: regras (auto, 2h, 30 dias, 24h)', (await setRules(D, rules)).status === 200);
  const svc = await services(D);
  const s90 = svc.find((s) => s.duration_minutes === 90);
  const s120 = svc.find((s) => s.duration_minutes === 120);
  const avail = async (date, q) => http('GET', `/api/scheduling/availability?slug=${D.slug}&date=${date}&${q}`, { ip: newIp() });
  const busyOf = async () => db.get('appointments', `studio_id=eq.${D.id}&status=neq.canceled&origin=neq.record&select=starts_at,ends_at`);
  const blocksOf = async () => db.get('schedule_blocks', `studio_id=eq.${D.id}&select=start_date,end_date,all_day,start_time,end_time`);
  const compare = async (label, date, q, duration, minNotice = rules.min_notice_minutes, windowDays = rules.booking_window_days) => {
    const r = await avail(date, q);
    const got = (r.json?.slots || []).map((s) => s.startsAt).sort();
    const exp = expectedSlots({ date, duration, hours: STD_HOURS, blocks: await blocksOf(), busy: await busyOf(), minNotice, windowDays });
    check(`horários livres: ${label} (${exp.length} horários)`, r.status === 200 && same(got, exp), `app=${got.length} conta=${exp.length} ${JSON.stringify(got.slice(0, 3))} vs ${JSON.stringify(exp.slice(0, 3))}`);
    return r;
  };

  // dias de referência
  const findDay = (pred, from = 2) => { for (let i = from; i < from + 14; i++) if (pred(spWeekday(spDate(i)))) return spDate(i); };
  const mon = findDay((w) => w >= 1 && w <= 5);
  const sat = findDay((w) => w === 6);
  const sun = findDay((w) => w === 0);

  // ---- horários livres x conta independente
  await compare('dia útil, serviço de 90 min (almoço respeitado)', mon, `service_id=${s90.id}`, 90);
  await compare('dia útil, serviço de 120 min', mon, `service_id=${s120.id}`, 120);
  await compare('sábado (só manhã)', sat, `service_id=${s90.id}`, 90);
  const rSun = await avail(sun, `service_id=${s90.id}`);
  check('horários livres: domingo (fechado) não tem horário', rSun.status === 200 && rSun.json?.slots?.length === 0);
  const items2 = `${s90.id},${s120.id}`;
  await compare('dois serviços juntos (210 min, não atravessa o almoço)', mon, `items=${items2}`, 210);
  check('horários livres: data passada não tem horário', (await avail(spDate(-1), `service_id=${s90.id}`)).json?.slots?.length === 0);
  // janela
  let k = 20; while (spWeekday(spDate(k)) === 0 || spWeekday(spDate(k + 1)) === 0) k++;
  await setRules(D, { booking_window_days: k });
  const inW = await avail(spDate(k), `service_id=${s90.id}`);
  const outW = await avail(spDate(k + 1), `service_id=${s90.id}`);
  check(`janela: último dia (${k}) aberto, dia seguinte fechado`, inW.json?.slots?.length > 0 && outW.json?.slots?.length === 0, `${inW.json?.slots?.length}/${outW.json?.slots?.length}`);
  await setRules(D, { booking_window_days: rules.booking_window_days });
  // antecedência de 1 dia
  await setRules(D, { min_notice_minutes: 1440 });
  const tom = spDate(1);
  await compare('antecedência de 1 dia (amanhã só depois de agora+24h)', tom, `service_id=${s90.id}`, 90, 1440);
  await setRules(D, { min_notice_minutes: rules.min_notice_minutes });
  // bloqueio parcial
  await http('POST', '/api/professional/schedule-blocks', { jar: D.jar, ip: newIp(), body: { slug: D.slug, start_date: mon, end_date: mon, all_day: false, start_time: '14:00', end_time: '16:00', reason: 'Curso' } });
  await compare('com bloqueio 14:00–16:00', mon, `service_id=${s90.id}`, 90);
  const blkAll = await http('POST', '/api/professional/schedule-blocks', { jar: D.jar, ip: newIp(), body: { slug: D.slug, start_date: sat, end_date: sat, all_day: true } });
  const rSat = await avail(sat, `service_id=${s90.id}`);
  check('bloqueio de dia inteiro: dia sem horários', rSat.json?.slots?.length === 0);
  await http('DELETE', `/api/professional/schedule-blocks/${blkAll.json?.block?.id}?slug=${D.slug}`, { jar: D.jar, ip: newIp() });

  // ---- agendar (automático)
  const book = (body, ip = newIp()) => http('POST', '/api/scheduling/book', { ip, body: { slug: D.slug, client_name: 'Maria E2E', client_whatsapp: '(11) 98765-4321', ...body } });
  const t10 = spInstant(mon, '09:00');
  const b1 = await book({ items: [{ service_id: s90.id }], starts_at: t10, client_notes: 'Primeira vez <b>oi</b>' });
  check('agendar (automático): confirmado na hora', b1.status === 200 && b1.json?.appointment?.status === 'confirmed', `${b1.status} ${b1.json?.message || ''}`);
  check('agendar: resposta não expõe o token por dentro do objeto', b1.json?.appointment && !('manage_token' in b1.json.appointment));
  check('agendar: devolve link do agendamento e do .ics', /\/c\/.+\/agendamento\//.test(b1.json?.manageUrl || '') && /\/ics\?slug=/.test(b1.json?.icsUrl || ''));
  const [a1] = await db.get('appointments', `id=eq.${b1.json?.appointment?.id}&select=*,appointment_items(*)`);
  check('agendar: gravado com fim = início + duração, preço e origem certos',
    a1 && Date.parse(a1.ends_at) - Date.parse(a1.starts_at) === 90 * MIN && Number(a1.total_price) === Number(s90.price) && a1.origin === 'catalog' && a1.appointment_items.length === 1,
    JSON.stringify({ total: a1?.total_price, origin: a1?.origin }));
  const after = await avail(mon, `service_id=${s90.id}`);
  check('agendar: o horário some da lista (e os que batem com ele também)', !(after.json?.slots || []).some((s) => Date.parse(s.startsAt) < Date.parse(t10) + 90 * MIN && Date.parse(s.startsAt) + 90 * MIN > Date.parse(t10)));
  await compare('depois de um agendamento', mon, `service_id=${s90.id}`, 90);
  const b2 = await book({ items: [{ service_id: s90.id }], starts_at: t10, client_name: 'Joana E2E', client_whatsapp: '21999998888' });
  check('agendar: mesmo horário de novo → 409', b2.status === 409);
  const b2b = await book({ items: [{ service_id: s90.id }], starts_at: spInstant(mon, '09:30'), client_name: 'Joana E2E', client_whatsapp: '21999998888' });
  check('agendar: horário que bate pela metade → 409', b2b.status === 409);
  check('agendar: hora fora da grade de 30 min (10:15) → 409', (await book({ items: [{ service_id: s90.id }], starts_at: spInstant(mon, '10:15') })).status === 409);
  check('agendar: atravessando o almoço (11:00, 90 min) → 409', (await book({ items: [{ service_id: s90.id }], starts_at: spInstant(mon, '11:00') })).status === 409);
  check('agendar: fora do horário (20:00) → 409', (await book({ items: [{ service_id: s90.id }], starts_at: spInstant(mon, '20:00') })).status === 409);
  check('agendar: no passado → 409', (await book({ items: [{ service_id: s90.id }], starts_at: spInstant(spDate(-1), '10:00') })).status === 409);
  check('agendar: domingo → 409', (await book({ items: [{ service_id: s90.id }], starts_at: spInstant(sun, '10:00') })).status === 409);
  check('agendar: sem nome → 400', (await book({ items: [{ service_id: s90.id }], starts_at: spInstant(mon, '13:00'), client_name: '  ' })).status === 400);
  check('agendar: WhatsApp inválido → 400', (await book({ items: [{ service_id: s90.id }], starts_at: spInstant(mon, '13:00'), client_whatsapp: '123' })).status === 400);
  check('agendar: WhatsApp com DDD inexistente → 400', (await book({ items: [{ service_id: s90.id }], starts_at: spInstant(mon, '13:00'), client_whatsapp: '(20) 98888-7777' })).status === 400);
  check('agendar: data inválida → 400', (await book({ items: [{ service_id: s90.id }], starts_at: 'ontem' })).status === 400);
  check('agendar: serviço inexistente → 400', (await book({ items: [{ service_id: '00000000-0000-0000-0000-000000000000' }], starts_at: spInstant(mon, '13:00') })).status === 400);
  const other = ctx.C || ctx.B;
  if (other) {
    const [os] = await services(other);
    check('agendar: serviço de OUTRO estúdio → 400', (await book({ items: [{ service_id: os.id }], starts_at: spInstant(mon, '13:00') })).status === 400);
  }
  check('agendar: estúdio inexistente → 404', (await http('POST', '/api/scheduling/book', { ip: newIp(), body: { slug: 'nao-existe-e2e', items: [{ service_id: s90.id }], starts_at: spInstant(mon, '13:00'), client_name: 'X', client_whatsapp: '11988887777' } })).status === 404);
  const multi = await book({ items: [{ service_id: s90.id }, { service_id: s120.id }], starts_at: spInstant(findDay((w) => w >= 1 && w <= 5, 9), '13:00'), client_name: 'Paula E2E', client_whatsapp: '31988887777' });
  const [am] = multi.json?.appointment ? await db.get('appointments', `id=eq.${multi.json.appointment.id}&select=starts_at,ends_at,total_price,appointment_items(position,title)`) : [];
  check('agendar: dois serviços juntos (duração e preço somados, ordem dos itens)', am && Date.parse(am.ends_at) - Date.parse(am.starts_at) === 210 * MIN && Number(am.total_price) === Number(s90.price) + Number(s120.price),
    JSON.stringify(am || multi.json));

  // ---- mesma cliente com WhatsApp escrito de jeitos diferentes
  const formats = ['+55 (11) 98765-4321', '011 98765 4321', '11987654321', '(11) 8765-4321'];
  let slotIdx = 0;
  const free = (await avail(findDay((w) => w >= 1 && w <= 5, 6), `service_id=${s90.id}`)).json?.slots || [];
  for (const f of formats) {
    const s = free[slotIdx]; slotIdx += 3; // 90 min = 3 passos de 30
    if (!s) break;
    await book({ items: [{ service_id: s90.id }], starts_at: s.startsAt, client_name: 'Maria E2E', client_whatsapp: f });
  }
  const maria = await db.get('clients', `studio_id=eq.${D.id}&name=ilike.Maria*&select=id,whatsapp`);
  check('cliente: o mesmo celular escrito de 5 jeitos vira UMA cliente só', maria.length === 1, JSON.stringify(maria.map((m) => m.whatsapp)));

  // ---- modo aprovação
  await setRules(D, { booking_mode: 'approval' });
  const tue = findDay((w) => w >= 1 && w <= 5, 3) === mon ? findDay((w) => w >= 1 && w <= 5, 4) : findDay((w) => w >= 1 && w <= 5, 3);
  const bp = await book({ items: [{ service_id: s90.id }], starts_at: spInstant(tue, '09:00'), client_name: 'Bruna E2E', client_whatsapp: '41988887777' });
  check('agendar (com aprovação): fica aguardando', bp.status === 200 && bp.json?.appointment?.status === 'pending');
  check('agendar (com aprovação): o pendente já segura o horário', (await book({ items: [{ service_id: s90.id }], starts_at: spInstant(tue, '09:00'), client_name: 'Outra E2E', client_whatsapp: '41977776666' })).status === 409);
  await setRules(D, { booking_mode: 'auto' });

  // ---- página do agendamento, .ics, cancelar
  const manage = b1.json?.manageUrl;
  const token = manage?.split('/').pop();
  const pg = await http('GET', manage, {});
  check('página do agendamento: abre pelo link', pg.status === 200 && pg.text.includes(s90.title));
  check('página do agendamento: observação da cliente aparece escapada (sem HTML ativo)', !pg.text.includes('<b>oi</b>'));
  const pgWrong = await http('GET', `/c/${other?.slug || 'x'}/agendamento/${token}`, {});
  check('página do agendamento: com o endereço de outro estúdio não mostra nada', !pgWrong.text.includes(s90.title) || !pgWrong.text.includes('Maria'), String(pgWrong.status));
  const pgFake = await http('GET', `/c/${D.slug}/agendamento/token-falso-123`, {});
  check('página do agendamento: token inventado não mostra agendamento', !pgFake.text.includes('Maria E2E'));
  const ics = await http('GET', b1.json.icsUrl, {});
  check('.ics: arquivo de calendário válido', ics.status === 200 && /text\/calendar/.test(ics.headers.get('content-type') || '') && ics.text.includes('BEGIN:VCALENDAR') && ics.text.includes('DTSTART'));
  const cancelB = await http('POST', `/api/scheduling/appointment/${token}/cancel`, { ip: newIp(), body: { slug: other?.slug || 'x' } });
  check('cancelar: token com o endereço de outro estúdio → 404', cancelB.status === 404);
  const c1 = await http('POST', `/api/scheduling/appointment/${token}/cancel`, { ip: newIp(), body: { slug: D.slug } });
  const [ac] = await db.get('appointments', `id=eq.${a1.id}&select=status,canceled_by,canceled_at`);
  check('cancelar (dentro do prazo): cancelado pela cliente', c1.status === 200 && ac.status === 'canceled' && ac.canceled_by === 'client' && ac.canceled_at);
  check('cancelar: de novo → 409', (await http('POST', `/api/scheduling/appointment/${token}/cancel`, { ip: newIp(), body: { slug: D.slug } })).status === 409);
  check('.ics de agendamento cancelado → 404', (await http('GET', b1.json.icsUrl, {})).status === 404);
  const freeAgain = await avail(mon, `service_id=${s90.id}`);
  check('cancelar: o horário volta a ficar livre', (freeAgain.json?.slots || []).some((s) => s.startsAt === t10));
  // fora do prazo
  await setRules(D, { cancellation_notice_hours: 720 });
  const late = await book({ items: [{ service_id: s90.id }], starts_at: spInstant(tue, '13:00'), client_name: 'Tardia E2E', client_whatsapp: '51988887777' });
  const lt = late.json?.manageUrl?.split('/').pop();
  const c2 = await http('POST', `/api/scheduling/appointment/${lt}/cancel`, { ip: newIp(), body: { slug: D.slug } });
  check('cancelar (fora do prazo): recusado com aviso para falar no WhatsApp', c2.status === 409 && /WhatsApp/.test(c2.json?.message || ''), `${c2.status} ${c2.json?.message}`);
  await setRules(D, { cancellation_notice_hours: rules.cancellation_notice_hours });

  // ---- estúdio desativado pelo admin
  const adm = await adminLogin();
  const dis = await http('PATCH', '/api/admin/catalog-actions', { jar: adm, ip: newIp(), body: { id: D.id, disabled: true } });
  const avDis = await avail(tue, `service_id=${s90.id}`);
  const bkDis = await book({ items: [{ service_id: s90.id }], starts_at: spInstant(tue, '15:00') });
  check('estúdio desativado pelo admin: sem horários e sem agendar', dis.status === 200 && avDis.status === 400 && bkDis.status === 400, `${dis.status}/${avDis.status}/${bkDis.status}`);
  await http('PATCH', '/api/admin/catalog-actions', { jar: adm, ip: newIp(), body: { id: D.id, disabled: false } });
  check('estúdio reativado: volta a agendar', (await avail(tue, `service_id=${s90.id}`)).status === 200);

  // ---- tempo de resposta
  const times = [];
  for (let i = 0; i < 10; i++) times.push((await avail(mon, `service_id=${s90.id}`)).ms);
  times.sort((a, b) => a - b);
  note('desempenho: horários livres', `mediana ${times[5]} ms, pior ${times[9]} ms (10 chamadas)`);
}
