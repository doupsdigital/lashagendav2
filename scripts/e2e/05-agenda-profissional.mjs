// 05 — Agenda da profissional: manual, aprovar/recusar, concluir, falta, desfazer, cancelar, remarcar, registro antigo.
import { suite, check, note, http, db, newIp, buyStudio, setHours, setRules, STD_HOURS, services, spDate, spWeekday, spInstant } from './lib.mjs';

export default async function run(ctx) {
  suite('05 Agenda da profissional');
  const E = await buyStudio('Agenda');
  ctx.E = E;
  await setHours(E, STD_HOURS);
  await setRules(E, { booking_mode: 'approval', min_notice_minutes: 0, booking_window_days: 60, cancellation_notice_hours: 24 });
  const svc = await services(E);
  const s90 = svc.find((s) => s.duration_minutes === 90);
  const s120 = svc.find((s) => s.duration_minutes === 120);
  const findDay = (pred, from = 2) => { for (let i = from; i < from + 14; i++) if (pred(spWeekday(spDate(i)))) return spDate(i); };
  const d1 = findDay((w) => w >= 1 && w <= 5, 2);
  const d2 = findDay((w) => w >= 1 && w <= 5, 9);
  const sun = findDay((w) => w === 0);

  const manual = (body) => http('POST', '/api/professional/appointments', { jar: E.jar, ip: newIp(), body: { slug: E.slug, ...body } });
  const act = (id, body, jar = E.jar) => http('PATCH', `/api/professional/appointments/${id}`, { jar, ip: newIp(), body });
  const resch = (id, body, jar = E.jar) => http('POST', `/api/professional/appointments/${id}/reschedule`, { jar, ip: newIp(), body });
  const st = async (id) => (await db.get('appointments', `id=eq.${id}&select=status,amount_received,canceled_by,cancel_reason,starts_at,ends_at`))[0];

  // ---- agendamento manual
  const m0 = await manual({ items: [{ service_id: s90.id }], starts_at: spInstant(d1, '09:00') });
  check('manual: sem cliente → 400', m0.status === 400);
  const m1 = await manual({ items: [{ service_id: s90.id }], starts_at: spInstant(d1, '09:00'), client_name: 'Carla E2E', client_whatsapp: '11977776666', notes: 'Cliente indicada' });
  check('manual: cliente nova + horário livre → confirmado', m1.status === 200 && m1.json?.appointment?.status === 'confirmed', `${m1.status} ${m1.json?.message || ''}`);
  const [carla] = await db.get('clients', `studio_id=eq.${E.id}&name=eq.Carla E2E&select=id,source`);
  check('manual: cliente criada com origem "manual"', carla?.source === 'manual', JSON.stringify(carla));
  const m2 = await manual({ items: [{ service_id: s90.id }], starts_at: spInstant(d1, '10:00'), client_id: carla.id });
  check('manual: choque com outro agendamento → 409 (sem opção de forçar)', m2.status === 409 && m2.json?.reason === 'conflict' && !m2.json?.needsConfirmation);
  const m3 = await manual({ items: [{ service_id: s90.id }], starts_at: spInstant(d1, '19:00'), client_id: carla.id });
  check('manual: fora do horário → pede confirmação', m3.status === 409 && m3.json?.needsConfirmation === true && m3.json?.reason === 'outside_hours');
  const m4 = await manual({ items: [{ service_id: s90.id }], starts_at: spInstant(d1, '19:00'), client_id: carla.id, allow_outside_hours: true });
  check('manual: fora do horário confirmado → grava', m4.status === 200 && m4.json?.outsideHours === true);
  const m5 = await manual({ items: [{ service_id: s90.id }], starts_at: spInstant(sun, '10:15'), client_id: carla.id, allow_outside_hours: true });
  check('manual: domingo 10:15 (hora quebrada) com confirmação → grava', m5.status === 200);
  await http('POST', '/api/professional/schedule-blocks', { jar: E.jar, ip: newIp(), body: { slug: E.slug, start_date: d2, end_date: d2, all_day: false, start_time: '13:00', end_time: '15:00' } });
  const m6 = await manual({ items: [{ service_id: s90.id }], starts_at: spInstant(d2, '13:00'), client_id: carla.id });
  check('manual: em horário trancado → pede confirmação (motivo "blocked")', m6.status === 409 && m6.json?.reason === 'blocked');
  const m7 = await manual({ items: [{ service_id: s90.id }, { service_id: s90.id }], starts_at: spInstant(d2, '09:00'), client_id: carla.id });
  check('manual: serviço repetido → 400', m7.status === 400);
  const m8 = await manual({ items: svc.slice(0, 6).map((s) => ({ service_id: s.id })), starts_at: spInstant(d2, '09:00'), client_id: carla.id, allow_outside_hours: true });
  check('manual: mais de 5 serviços → 400', m8.status === 400, String(m8.status));
  const otherClient = ctx.D ? (await db.get('clients', `studio_id=eq.${ctx.D.id}&select=id&limit=1`))[0] : null;
  if (otherClient) {
    const m9 = await manual({ items: [{ service_id: s90.id }], starts_at: spInstant(d2, '16:00'), client_id: otherClient.id });
    check('manual: cliente de OUTRO estúdio → recusado', m9.status === 400, String(m9.status));
  }
  const m10 = await manual({ items: [{ service_id: s90.id }], starts_at: spInstant(spDate(-2), '10:00'), client_id: carla.id, allow_outside_hours: true });
  check('manual: no passado (lançar atrasado) é permitido', m10.status === 200, `${m10.status} ${m10.json?.message || ''}`);

  // ---- aprovar / recusar (pendentes vindos da cliente)
  const book = (t, name, wa) => http('POST', '/api/scheduling/book', { ip: newIp(), body: { slug: E.slug, items: [{ service_id: s90.id }], starts_at: t, client_name: name, client_whatsapp: wa } });
  const p1 = (await book(spInstant(d1, '13:00'), 'Pendente Um', '21988881111')).json?.appointment?.id;
  const p2 = (await book(spInstant(d1, '15:00'), 'Pendente Dois', '21988882222')).json?.appointment?.id;
  check('preparo: 2 pendentes criados pela cliente', Boolean(p1 && p2));
  check('aprovar: pendente → confirmado', (await act(p1, { status: 'confirmed' })).status === 200 && (await st(p1)).status === 'confirmed');
  check('aprovar de novo → 409', (await act(p1, { status: 'confirmed' })).status === 409);
  const rj = await act(p2, { status: 'canceled', cancel_reason: '  Não   atendo   esse   dia  ' });
  const s2 = await st(p2);
  check('recusar: vira cancelado pela profissional, motivo limpo', rj.status === 200 && s2.status === 'canceled' && s2.canceled_by === 'professional' && s2.cancel_reason === 'Não atendo esse dia', JSON.stringify(s2));
  check('cancelado não volta (→ confirmado = 409)', (await act(p2, { status: 'confirmed' })).status === 409);
  const p3 = (await book(spInstant(d2, '09:00'), 'Pendente Tres', '21988883333')).json?.appointment?.id;
  check('pendente não pode ser concluído direto → 409', (await act(p3, { status: 'completed' })).status === 409);
  check('status inventado → 400', (await act(p3, { status: 'pago' })).status === 400);
  check('id inexistente → 404', (await act('00000000-0000-0000-0000-000000000000', { status: 'confirmed' })).status === 404);
  if (ctx.D?.jar) check('sessão de outro estúdio não aprova → 401', (await act(p3, { status: 'confirmed' }, ctx.D.jar)).status === 401);

  // ---- concluir / falta / desfazer
  const id1 = m1.json.appointment.id;
  check('concluir com valor "1.200,50" → 1200.50', (await act(id1, { status: 'completed', amount_received: '1.200,50' })).status === 200 && Number((await st(id1)).amount_received) === 1200.5);
  check('trocar concluído → falta (valor zera)', (await act(id1, { status: 'no_show' })).status === 200 && (await st(id1)).amount_received === null);
  check('desfazer falta → confirmado', (await act(id1, { status: 'confirmed' })).status === 200 && (await st(id1)).status === 'confirmed');
  check('concluir sem valor → usa o preço do serviço', (await act(id1, { status: 'completed' })).status === 200 && Number((await st(id1)).amount_received) === Number(s90.price));
  await act(id1, { status: 'confirmed' });
  check('concluir com valor inválido ("abc") → 400', (await act(id1, { status: 'completed', amount_received: 'abc' })).status === 400);
  check('concluir com valor negativo → 400', (await act(id1, { status: 'completed', amount_received: '-50' })).status === 400);
  check('concluir com "R$ 150" → 150', (await act(id1, { status: 'completed', amount_received: 'R$ 150' })).status === 200 && Number((await st(id1)).amount_received) === 150);

  // ---- remarcar
  const id4 = m4.json.appointment.id;
  const r1 = await resch(id4, { starts_at: spInstant(d1, '09:30') });
  check('remarcar: para horário ocupado → 409 conflito', r1.status === 409 && r1.json?.reason === 'conflict');
  const r2 = await resch(id4, { starts_at: spInstant(d2, '16:00') });
  const s4 = await st(id4);
  check('remarcar: para horário livre → muda início e fim (mesma duração)', r2.status === 200 && s4.starts_at.startsWith(spInstant(d2, '16:00').slice(0, 16)) && Date.parse(s4.ends_at) - Date.parse(s4.starts_at) === 90 * 60e3, `${r2.status} ${r2.json?.message || ''}`);
  check('remarcar: para o mesmo horário → 400', (await resch(id4, { starts_at: spInstant(d2, '16:00') })).status === 400);
  check('remarcar: para horário trancado → pede confirmação', (await resch(id4, { starts_at: spInstant(d2, '13:30') })).json?.reason === 'blocked');
  check('remarcar: cancelado → 409', (await resch(p2, { starts_at: spInstant(d2, '17:00') })).status === 409);
  check('remarcar: concluído → 409', (await resch(id1, { starts_at: spInstant(d2, '17:00') })).status === 409);
  check('remarcar: data inválida → 400', (await resch(id4, { starts_at: 'amanhã' })).status === 400);
  if (ctx.D?.jar) check('remarcar: sessão de outro estúdio → 401', (await resch(id4, { starts_at: spInstant(d2, '10:30') }, ctx.D.jar)).status === 401);

  // ---- cancelar confirmado
  const id5 = m5.json.appointment.id;
  check('cancelar confirmado (sem motivo) → ok, motivo vazio', (await act(id5, { status: 'canceled' })).status === 200 && (await st(id5)).cancel_reason === null);
  const longReason = 'x'.repeat(400);
  const id10 = m10.json.appointment.id;
  await act(id10, { status: 'canceled', cancel_reason: longReason });
  check('motivo de cancelamento cortado em 300 letras', ((await st(id10)).cancel_reason || '').length === 300);

  // ---- registro de atendimento antigo (não ocupa horário)
  const rec = (body) => http('POST', `/api/professional/clients/${carla.id}/records`, { jar: E.jar, ip: newIp(), body: { slug: E.slug, ...body } });
  check('registro: data no futuro → 400', (await rec({ date: spDate(3), items: [{ service_id: s90.id }] })).status === 400);
  check('registro: data inválida (31/02) → 400', (await rec({ date: '2026-02-31', items: [{ service_id: s90.id }] })).status === 400);
  const rc1 = await rec({ date: spDate(-30), items: [{ service_id: s90.id }], amount_received: '100', notes: 'antigo' });
  check('registro: atendimento antigo salvo', rc1.status === 200, `${rc1.status} ${rc1.json?.message || ''}`);
  const rc2 = await rec({ date: spDate(-30), items: [{ service_id: s120.id }], amount_received: '150' });
  check('registro: dois no mesmo dia não dão choque de horário', rc2.status === 200);
  const recs = await db.get('appointments', `client_id=eq.${carla.id}&origin=eq.record&select=id,status,starts_at`);
  check('registro: gravado como concluído e origem "registro"', recs.length === 2 && recs.every((r) => r.status === 'completed'));
  const today = spDate(0);
  const rc3 = await rec({ date: today, items: [{ service_id: s90.id }] });
  const wd = spWeekday(today);
  if (wd >= 1 && wd <= 5) {
    const av = await http('GET', `/api/scheduling/availability?slug=${E.slug}&service_id=${s90.id}&date=${today}`, { ip: newIp() });
    note('registro de hoje', `salvo=${rc3.status}; horários de hoje continuam aparecendo: ${av.json?.slots?.length ?? 0}`);
  }
  const recId = recs[0]?.id;
  if (ctx.D?.jar && recId) check('registro: sessão de outro estúdio não apaga → 401', (await http('DELETE', `/api/professional/clients/${carla.id}/records/${recId}?slug=${E.slug}`, { jar: ctx.D.jar, ip: newIp() })).status === 401);
  check('registro: apagar o próprio → ok', (await http('DELETE', `/api/professional/clients/${carla.id}/records/${recId}?slug=${E.slug}`, { jar: E.jar, ip: newIp() })).status === 200 && (await db.count('appointments', `id=eq.${recId}`)) === 0);
  check('registro: a rota de apagar registro NÃO apaga agendamento normal', (await http('DELETE', `/api/professional/clients/${carla.id}/records/${id1}?slug=${E.slug}`, { jar: E.jar, ip: newIp() })).status === 404 && (await db.count('appointments', `id=eq.${id1}`)) === 1);
  check('remarcar um registro → 404', (await resch(recs[1].id, { starts_at: spInstant(d2, '17:00') })).status === 404);

  // ---- páginas da agenda
  for (const view of ['', '?view=mes', `?date=${d1}`]) {
    const pg = await http('GET', `/app/${E.slug}/agenda${view}`, { jar: E.jar });
    check(`página Agenda ${view || '(dia)'} abre`, pg.status === 200 && pg.text.includes('Abrir menu'), `${pg.status} ${pg.ms}ms`);
  }
}
