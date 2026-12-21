// 06 — Concorrência (muita gente ao mesmo tempo) e volume (estúdio cheio).
import { suite, check, note, http, db, newIp, buyStudio, setHours, setRules, STD_HOURS, services, spDate, spWeekday, spInstant, adminLogin, setKeep } from './lib.mjs';

const FIRST = ['Ana', 'Bia', 'Carla', 'Duda', 'Eva', 'Fabi', 'Gabi', 'Helô', 'Isa', 'Ju', 'Kel', 'Lari', 'Malu', 'Nina', 'Olívia', 'Paty', 'Rafa', 'Sofia', 'Tati', 'Vivi'];
const LAST = ['Souza', 'Lima', 'Alves', 'Rocha', 'Costa', 'Mendes', 'Pires', 'Dias'];
const DDD = ['11', '21', '31', '41', '51', '61', '62', '71'];

/** Executa em lotes paralelos (para não derrubar a máquina local). */
async function inBatches(items, size, fn) {
  const out = [];
  for (let i = 0; i < items.length; i += size) out.push(...(await Promise.all(items.slice(i, i + size).map(fn))));
  return out;
}
function pct(arr, p) { const s = [...arr].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))]; }

/** Nenhum agendamento ativo (não cancelado, não registro) se sobrepõe a outro do mesmo estúdio. */
export async function overlapCheck(studioIds) {
  let pairs = 0;
  for (const id of studioIds) {
    const rows = await db.get('appointments', `studio_id=eq.${id}&status=neq.canceled&origin=neq.record&select=starts_at,ends_at&order=starts_at`);
    for (let i = 1; i < rows.length; i++) if (Date.parse(rows[i].starts_at) < Date.parse(rows[i - 1].ends_at)) pairs++;
  }
  return pairs;
}

export default async function run(ctx) {
  suite('06 Concorrência e volume');

  // =============================== CONCORRÊNCIA (estúdio G)
  const G = await buyStudio('Corrida');
  ctx.G = G;
  await setHours(G, STD_HOURS);
  await setRules(G, { booking_mode: 'auto', min_notice_minutes: 0, booking_window_days: 60 });
  const gs = await services(G);
  const g90 = gs.find((s) => s.duration_minutes === 90);
  const days = []; for (let i = 2; days.length < 8; i++) { const w = spWeekday(spDate(i)); if (w >= 1 && w <= 5) days.push(spDate(i)); }
  const book = (S, sid, t, name, wa) => http('POST', '/api/scheduling/book', { ip: newIp(), body: { slug: S.slug, items: [{ service_id: sid }], starts_at: t, client_name: name, client_whatsapp: wa } });

  // 30 clientes no MESMO horário
  const t0 = spInstant(days[0], '09:00');
  const race = await Promise.all(Array.from({ length: 30 }, (_, i) => book(G, g90.id, t0, `Corrida ${i}`, `119${String(70000000 + i)}`)));
  const ok = race.filter((r) => r.status === 200).length;
  const conflict = race.filter((r) => r.status === 409).length;
  check('30 clientes no mesmo horário ao mesmo tempo → só 1 consegue, 29 recebem "já reservado"', ok === 1 && conflict === 29, `ok=${ok} 409=${conflict} outros=${race.filter((r) => r.status !== 200 && r.status !== 409).map((r) => r.status).join(',')}`);
  check('banco: só 1 agendamento ativo naquele horário', (await db.count('appointments', `studio_id=eq.${G.id}&starts_at=eq.${t0}&status=neq.canceled`)) === 1);
  note('concorrência: tempo das 30 tentativas', `mediana ${pct(race.map((r) => r.ms), 50)} ms, pior ${Math.max(...race.map((r) => r.ms))} ms`);
  const orphanClients = await db.count('clients', `studio_id=eq.${G.id}&name=like.Corrida*`);
  note('concorrência: clientes criadas pelas 30 tentativas', `${orphanClients} cadastros "Corrida N" ficaram na lista (quem perdeu a corrida também vira cliente cadastrada, sem agendamento)`);

  // horários que se sobrepõem pela metade, ao mesmo tempo
  const half = await Promise.all(['13:00', '13:30', '14:00', '14:30'].map((h, i) => book(G, g90.id, spInstant(days[0], h), `Meia ${i}`, `219${String(70000000 + i)}`)));
  const halfOk = half.filter((r) => r.status === 200).length;
  check('4 horários encavalados (13:00/13:30/14:00/14:30, 90 min) ao mesmo tempo → no máximo 2 passam e nada se sobrepõe', halfOk >= 1 && halfOk <= 2 && (await overlapCheck([G.id])) === 0, `passaram ${halfOk}`);

  // 20 horários diferentes em paralelo
  const distinct = [];
  for (const d of days.slice(1, 6)) for (const h of ['09:00', '10:30', '13:00', '16:30']) distinct.push(spInstant(d, h));
  const par = await Promise.all(distinct.map((t, i) => book(G, g90.id, t, `Paralela ${i}`, `319${String(70000000 + i)}`)));
  check('20 clientes em horários diferentes ao mesmo tempo → todos passam', par.every((r) => r.status === 200), par.map((r) => r.status).join(','));

  // mesmo WhatsApp em paralelo (cliente clicando várias vezes / várias abas)
  const dupDay = days[1];
  const dupFree = (await http('GET', `/api/scheduling/availability?slug=${G.slug}&service_id=${g90.id}&date=${days[2]}`, { ip: newIp() })).json?.slots || [];
  const dupTimes = [dupFree[1], dupFree[4]].filter(Boolean).map((s) => s.startsAt);
  const dup = await Promise.all([...dupTimes, ...dupTimes].map((t) => book(G, g90.id, t, 'Mesma Pessoa', '(41) 99123-4567')));
  const sameClient = await db.count('clients', `studio_id=eq.${G.id}&whatsapp_digits=eq.41991234567`);
  check('mesmo WhatsApp agendando em paralelo → 1 cliente só no cadastro', sameClient === 1, `clientes=${sameClient}; respostas ${dup.map((r) => r.status).join(',')}`);
  void dupDay;

  // aprovar o mesmo pendente 5× ao mesmo tempo
  await setRules(G, { booking_mode: 'approval' });
  const pend = await book(G, g90.id, spInstant(days[3], '15:00'), 'Pendente Corrida', '51991112222');
  const pid = pend.json?.appointment?.id;
  const appr = await Promise.all(Array.from({ length: 5 }, () => http('PATCH', `/api/professional/appointments/${pid}`, { jar: G.jar, ip: newIp(), body: { status: 'confirmed' } })));
  check('aprovar o mesmo pendente 5× ao mesmo tempo → 1 sucesso, 4 avisos', appr.filter((r) => r.status === 200).length === 1 && appr.filter((r) => r.status === 409).length === 4, appr.map((r) => r.status).join(','));

  // cliente cancela e profissional conclui no mesmo instante
  const pend2 = await book(G, g90.id, spInstant(days[4], '15:00'), 'Disputa', '51991113333');
  const p2 = pend2.json?.appointment?.id;
  const tok = pend2.json?.manageUrl?.split('/').pop();
  await http('PATCH', `/api/professional/appointments/${p2}`, { jar: G.jar, ip: newIp(), body: { status: 'confirmed' } });
  const [cc, pc] = await Promise.all([
    http('POST', `/api/scheduling/appointment/${tok}/cancel`, { ip: newIp(), body: { slug: G.slug } }),
    http('PATCH', `/api/professional/appointments/${p2}`, { jar: G.jar, ip: newIp(), body: { status: 'canceled', cancel_reason: 'ela' } }),
  ]);
  const [fin] = await db.get('appointments', `id=eq.${p2}&select=status,canceled_by`);
  check('cliente e profissional cancelando ao mesmo tempo → um vence, o outro recebe aviso, estado final coerente', [cc.status, pc.status].filter((s) => s === 200).length === 1 && fin.status === 'canceled', `cliente=${cc.status} prof=${pc.status} final=${fin.status}/${fin.canceled_by}`);

  // dois remarcando para o mesmo horário
  await setRules(G, { booking_mode: 'auto' });
  const ra = await book(G, g90.id, spInstant(days[6], '13:00'), 'Remarca A', '61991110001');
  const rb = await book(G, g90.id, spInstant(days[6], '15:00'), 'Remarca B', '61991110002');
  const target = spInstant(days[6], '09:00');
  const rr = await Promise.all([ra, rb].map((r) => http('POST', `/api/professional/appointments/${r.json.appointment.id}/reschedule`, { jar: G.jar, ip: newIp(), body: { starts_at: target } })));
  check('remarcar 2 agendamentos para o mesmo horário ao mesmo tempo → só 1', rr.filter((r) => r.status === 200).length === 1, rr.map((r) => r.status).join(','));

  // profissional encaixando manual no mesmo horário em que a cliente agenda
  const t5 = spInstant(days[6], '16:30');
  const [mc, bc] = await Promise.all([
    http('POST', '/api/professional/appointments', { jar: G.jar, ip: newIp(), body: { slug: G.slug, items: [{ service_id: g90.id }], starts_at: t5, client_name: 'Manual Disputa', client_whatsapp: '61991110003' } }),
    book(G, g90.id, t5, 'Online Disputa', '61991110004'),
  ]);
  check('manual da profissional x agendamento online no mesmo horário → só 1', [mc.status, bc.status].filter((s) => s === 200).length === 1, `manual=${mc.status} online=${bc.status}`);
  check('banco: estúdio da corrida sem nenhum horário sobreposto', (await overlapCheck([G.id])) === 0);

  // =============================== VOLUME (estúdio F — fica para a dona olhar)
  const F = await buyStudio('Cheio');
  ctx.F = F;
  await http('PUT', '/api/professional/business', { jar: F.jar, ip: newIp(), body: { slug: F.slug, owner_name: 'Fernanda Teste', studio_name: 'Studio Cheio (teste)', whatsapp: '(11) 98888-1234', instagram: '@studiocheio', address: 'Rua Exemplo, 100 — São Paulo', maps_url: '' } });
  await setHours(F, STD_HOURS);
  await setRules(F, { booking_mode: 'auto', min_notice_minutes: 0, booking_window_days: 90, cancellation_notice_hours: 24, post_booking_message: 'Chegue 5 minutinhos antes. Obrigada!' });
  const withVar = new Set((await db.get('service_variations', `select=service_id&service_id=in.(${(await services(F)).map((s) => s.id).join(',')})`)).map((v) => v.service_id));
  const fs = (await services(F)).filter((s) => s.duration_minutes <= 120 && s.bookable && !withVar.has(s.id));
  setKeep(F.id);
  const adm = await adminLogin();
  await http('PATCH', '/api/admin/catalog-actions', { jar: adm, ip: newIp(), body: { id: F.id, manual_pro: true } });

  // 150 clientes
  const tC = Date.now();
  const clientDefs = Array.from({ length: 150 }, (_, i) => ({
    name: `${FIRST[i % FIRST.length]} ${LAST[Math.floor(i / FIRST.length) % LAST.length]}${i >= 160 ? ` ${i}` : ''}`,
    whatsapp: `${DDD[i % DDD.length]}9${String(81000000 + i * 7919).slice(-8)}`,
  }));
  const created = await inBatches(clientDefs, 15, (c) => http('POST', '/api/professional/clients', { jar: F.jar, ip: newIp(), body: { slug: F.slug, ...c } }));
  const clients = created.map((r, i) => (r.status === 200 ? { id: r.json.client.id, ...clientDefs[i] } : null)).filter(Boolean);
  check('volume: 150 clientes cadastradas', clients.length === 150, `ok=${clients.length} erros=${created.filter((r) => r.status !== 200).map((r) => r.status).join(',')}`);
  note('volume: tempo para cadastrar 150 clientes', `${Math.round((Date.now() - tC) / 1000)} s (lotes de 15)`);
  const clientIds = created.filter((r) => r.status === 200).map((r) => r.json.client.id);

  // passado: 120 dias, seg–sáb, 3 por dia (manual, lançado depois)
  const pastJobs = [];
  for (let i = 120; i >= 1; i--) {
    const d = spDate(-i); const w = spWeekday(d);
    if (w === 0) continue;
    const times = w === 6 ? ['09:00', '11:00'] : ['09:00', '13:00', '15:30'];
    times.forEach((h, j) => pastJobs.push({ d, h, svc: fs[(i + j) % fs.length], client: clientIds[(i * 3 + j) % clientIds.length], r: (i * 7 + j * 13) % 20 }));
  }
  const tP = Date.now();
  const pastRes = await inBatches(pastJobs, 12, (j) => http('POST', '/api/professional/appointments', { jar: F.jar, ip: newIp(), body: { slug: F.slug, items: [{ service_id: j.svc.id }], starts_at: spInstant(j.d, j.h), client_id: j.client, allow_outside_hours: true } }));
  check(`volume: ${pastJobs.length} agendamentos passados lançados`, pastRes.every((r) => r.status === 200), pastRes.filter((r) => r.status !== 200).slice(0, 3).map((r) => `${r.status} ${r.json?.message}`).join(' | '));
  // desfecho: 75% concluído (valor variado), 10% falta, 15% cancelado
  const outcome = pastRes.map((r, i) => ({ id: r.json?.appointment?.id, r: pastJobs[i].r, price: Number(pastJobs[i].svc.price) })).filter((x) => x.id);
  const actRes = await inBatches(outcome, 12, (x) => {
    const body = x.r < 15 ? { status: 'completed', amount_received: x.r % 4 === 0 ? String(x.price + 20) : undefined } : x.r < 17 ? { status: 'no_show' } : { status: 'canceled', cancel_reason: 'Cliente desmarcou' };
    return http('PATCH', `/api/professional/appointments/${x.id}`, { jar: F.jar, ip: newIp(), body });
  });
  check('volume: desfechos marcados (concluído/falta/cancelado)', actRes.every((r) => r.status === 200), actRes.filter((r) => r.status !== 200).slice(0, 3).map((r) => r.status).join(','));
  note('volume: tempo para lançar e fechar o passado', `${Math.round((Date.now() - tP) / 1000)} s para ${pastJobs.length} agendamentos + ${outcome.length} mudanças de status`);

  // futuro: 30 dias, metade pela cliente (online), metade manual
  const futJobs = [];
  for (let i = 1; i <= 30; i++) {
    const d = spDate(i); const w = spWeekday(d);
    if (w === 0) continue;
    const times = w === 6 ? ['09:00', '11:00'] : ['09:00', '13:00', '15:30'];
    times.forEach((h, j) => { if ((i + j) % 5 !== 0) futJobs.push({ d, h, svc: fs[(i + j) % fs.length], c: clients[(i * 5 + j) % clients.length], online: (i + j) % 2 === 0 }); });
  }
  const futRes = await inBatches(futJobs, 12, (j) => (j.online
    ? book(F, j.svc.id, spInstant(j.d, j.h), j.c.name, j.c.whatsapp)
    : http('POST', '/api/professional/appointments', { jar: F.jar, ip: newIp(), body: { slug: F.slug, items: [{ service_id: j.svc.id }], starts_at: spInstant(j.d, j.h), client_id: j.c.id, allow_outside_hours: true } })));
  check(`volume: ${futJobs.length} agendamentos futuros (metade online)`, futRes.every((r) => r.status === 200), futRes.filter((r) => r.status !== 200).slice(0, 3).map((r) => `${r.status} ${r.json?.message}`).join(' | '));
  check('volume: agendar online com o WhatsApp de cliente já cadastrada não cria cliente nova', (await db.count('clients', `studio_id=eq.${F.id}`)) === 150);
  // alguns pendentes para a lista "aguardando"
  await setRules(F, { booking_mode: 'approval' });
  const pendDays = futJobs.filter((j) => j.h === '13:00').slice(0, 4).map((j) => j.d);
  for (const [k, d] of pendDays.entries()) {
    const free = (await http('GET', `/api/scheduling/availability?slug=${F.slug}&service_id=${fs[0].id}&date=${d}`, { ip: newIp() })).json?.slots || [];
    if (free[0]) await book(F, fs[0].id, free[0].startsAt, clients[k].name, clients[k].whatsapp);
  }
  check('volume: pendentes na lista "aguardando"', (await db.count('appointments', `studio_id=eq.${F.id}&status=eq.pending`)) >= 1);
  await setRules(F, { booking_mode: 'auto' });

  // registros antigos (antes do período), como quem passa o caderno para o app
  const recJobs = Array.from({ length: 60 }, (_, i) => ({ c: clientIds[(i * 11) % clientIds.length], d: spDate(-125 - i * 2), svc: fs[i % fs.length] }));
  const recRes = await inBatches(recJobs, 12, (j) => http('POST', `/api/professional/clients/${j.c}/records`, { jar: F.jar, ip: newIp(), body: { slug: F.slug, date: j.d, items: [{ service_id: j.svc.id }], amount_received: String(j.svc.price) } }));
  check('volume: 60 registros de atendimentos antigos', recRes.every((r) => r.status === 200), recRes.filter((r) => r.status !== 200).slice(0, 2).map((r) => r.status).join(','));

  const total = await db.count('appointments', `studio_id=eq.${F.id}`);
  check('volume: estúdio cheio com ~400 agendamentos', total >= 350, `${total} agendamentos`);
  note('volume: estúdio cheio', `${total} agendamentos, 150 clientes, 120 dias para trás e 30 para frente — slug ${F.slug}`);

  // ---- tempos das telas com o estúdio cheio
  const pages = {
    'Início': `/app/${F.slug}/inicio`,
    'Agenda (dia)': `/app/${F.slug}/agenda`,
    'Agenda (mês)': `/app/${F.slug}/agenda?view=mes`,
    'Clientes': `/app/${F.slug}/clientes`,
    'Perfil da cliente': `/app/${F.slug}/clientes/${clientIds[0]}`,
    'Relatórios (padrão)': `/app/${F.slug}/relatorios`,
    'Relatórios (personalizado 120 dias)': `/app/${F.slug}/relatorios?periodo=personalizado&de=${spDate(-120)}&ate=${spDate(0)}`,
    'Catálogo público': `/c/${F.slug}`,
  };
  const timing = {};
  for (const [label, path] of Object.entries(pages)) {
    const ms = [];
    let status = 0;
    for (let i = 0; i < 5; i++) { const r = await http('GET', path, { jar: F.jar }); ms.push(r.ms); status = r.status; }
    timing[label] = pct(ms, 50);
    check(`estúdio cheio: "${label}" abre`, status === 200, String(status));
  }
  note('desempenho com estúdio cheio (mediana de 5, servidor local)', Object.entries(timing).map(([k, v]) => `${k}: ${v} ms`).join(' · '));
  ctx.timing = timing;
  const busy = await http('GET', `/api/scheduling/availability?slug=${F.slug}&service_id=${fs[0].id}&date=${futJobs[0].d}`, { ip: newIp() });
  note('desempenho: horários livres no estúdio cheio', `${busy.ms} ms`);
  const search = await http('GET', `/api/professional/clients?slug=${F.slug}&q=ana`, { jar: F.jar, ip: newIp() });
  check('estúdio cheio: busca de clientes ("ana") responde', search.status === 200 && Array.isArray(search.json?.clients) && search.json.clients.length > 0, `${search.status} ${search.ms}ms ${search.json?.clients?.length}`);

  // ---- invariante no banco: nenhum horário sobreposto em nenhum estúdio de teste
  const ids = [G.id, F.id, ctx.D?.id, ctx.E?.id, ctx.C?.id].filter(Boolean);
  check('banco: zero agendamentos ativos sobrepostos em todos os estúdios de teste', (await overlapCheck(ids)) === 0);
}
