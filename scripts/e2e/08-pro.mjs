// 08 — Pro: bloqueio no servidor sem Pro, compra/cancelamento/reembolso do Pro pela Cakto,
// ficha da cliente, relatórios (conferidos com conta no banco), sinal e cartão fidelidade.
import { suite, check, note, http, db, newIp, buyStudio, setHours, setRules, STD_HOURS, services, spDate, spWeekday, spInstant, webhook, orderId, PRODUCT, adminLogin, round2 } from './lib.mjs';

const brl = (v) => `R$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: Math.round(v * 100) % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;
const MONTH = 30 * 86400e3;

export default async function run(ctx) {
  suite('08 Pro');
  const H = await buyStudio('SemPro');
  ctx.H = H;
  await setHours(H, STD_HOURS);
  await setRules(H, { booking_mode: 'auto', min_notice_minutes: 0 });
  const hs = await services(H);
  const cl = await http('POST', '/api/professional/clients', { jar: H.jar, ip: newIp(), body: { slug: H.slug, name: 'Cliente Pro', whatsapp: '11981234500' } });
  const cid = cl.json.client.id;

  // ---------------- sem Pro: tudo bloqueado NO SERVIDOR
  const fichaPut = (S, id, body) => http('PUT', `/api/professional/clients/${id}/ficha`, { jar: S.jar, ip: newIp(), body: { slug: S.slug, ...body } });
  const consent = (S, id, method) => http(method, `/api/professional/clients/${id}/ficha/consent${method === 'DELETE' ? `?slug=${S.slug}` : ''}`, { jar: S.jar, ip: newIp(), body: method === 'POST' ? { slug: S.slug } : undefined });
  const deposit = (S, body) => http('PUT', '/api/professional/deposit', { jar: S.jar, ip: newIp(), body: { slug: S.slug, ...body } });
  const loyalty = (S, body) => http('PUT', '/api/professional/loyalty', { jar: S.jar, ip: newIp(), body: { slug: S.slug, ...body } });
  const redeem = (S, clientId) => http('POST', '/api/professional/loyalty/redeem', { jar: S.jar, ip: newIp(), body: { slug: S.slug, clientId } });
  const isPro403 = (r) => r.status === 403 && r.json?.code === 'pro_required';

  check('sem Pro: salvar ficha técnica → bloqueado (403)', isPro403(await fichaPut(H, cid, { technical: { formato_olho: 'amendoado' } })));
  check('sem Pro: registrar autorização da ficha → bloqueado', isPro403(await consent(H, cid, 'POST')));
  check('sem Pro: RETIRAR autorização continua liberado (direito da cliente)', (await consent(H, cid, 'DELETE')).status === 200);
  check('sem Pro: ligar sinal → bloqueado', isPro403(await deposit(H, { enabled: true, amount: 30, pixKey: 'pix@teste.com', deadlineHours: 12 })));
  check('sem Pro: ligar cartão fidelidade → bloqueado', isPro403(await loyalty(H, { enabled: true, goal: 5, reward: 'Manutenção grátis', serviceIds: [hs[0].id] })));
  check('sem Pro: dar prêmio da fidelidade → bloqueado', isPro403(await redeem(H, cid)));
  const rel = await http('GET', `/app/${H.slug}/relatorios`, { jar: H.jar });
  check('sem Pro: Relatórios mostram o convite do Pro, não os números', rel.status === 200 && !/atendimentos? concluídos?/.test(rel.text), String(rel.status));
  const fichaPg = await http('GET', `/app/${H.slug}/clientes/${cid}/ficha`, { jar: H.jar });
  check('sem Pro: página da ficha abre sem erro (mostra o convite)', fichaPg.status === 200);
  // o sinal ligado direto no banco não vale sem Pro
  await db.patch('studios', `id=eq.${H.id}`, { deposit_enabled: true, deposit_amount: 30, deposit_pix_key: 'pix@teste.com', deposit_deadline_hours: 12 });
  const d0 = (() => { for (let i = 2; i < 10; i++) if (spWeekday(spDate(i)) >= 1 && spWeekday(spDate(i)) <= 5) return spDate(i); })();
  const bk0 = await http('POST', '/api/scheduling/book', { ip: newIp(), body: { slug: H.slug, items: [{ service_id: hs[0].id }], starts_at: spInstant(d0, '09:00'), client_name: 'Sem Sinal', client_whatsapp: '11981234501' } });
  check('sem Pro: sinal ligado no banco NÃO é cobrado (agendamento confirma direto)', bk0.json?.appointment?.status === 'confirmed' && !bk0.json?.deposit, JSON.stringify(bk0.json?.appointment?.status));

  // ---------------- compra do Pro pela Cakto
  const proOrder = orderId('pro');
  const proPaidAt = new Date().toISOString();
  const buyPro = (event, extra = {}) => webhook(event, { id: proOrder, product: { id: PRODUCT.pro }, customer: { name: H.name, email: `${H.slug}@example.com` }, sck: H.previewCode, subscription: { id: `assin-${proOrder}` }, paidAt: proPaidAt, ...extra });
  const [before] = await db.get('studios', `id=eq.${H.id}&select=paid_until,pro_until`);
  const w1 = await buyPro('purchase_approved');
  const [afterPro] = await db.get('studios', `id=eq.${H.id}&select=paid_until,pro_until,plan_status,pro_subscription_ref`);
  const proLeft = Date.parse(afterPro.pro_until) - Date.now();
  check('Pro comprado: ativo por ~1 mês', w1.json?.ok && proLeft > 0.9 * MONTH && proLeft < 1.1 * MONTH + 86400e3, `${w1.json?.message} pro_until=${afterPro.pro_until}`);
  check('Pro comprado: guarda a assinatura do Pro', afterPro.pro_subscription_ref === `assin-${proOrder}`);
  note('Pro comprado: acesso básico', `paid_until antes ${before.paid_until?.slice(0, 10)} → depois ${afterPro.paid_until?.slice(0, 10)} (o Pro inclui o básico)`);
  const dupPro = await buyPro('purchase_approved');
  const [afterDup] = await db.get('studios', `id=eq.${H.id}&select=pro_until`);
  check('Pro: aviso repetido é ignorado (não soma mais um mês)', dupPro.json?.result === 'ignored' && afterDup.pro_until === afterPro.pro_until, `${dupPro.json?.result} ${dupPro.json?.message}`);
  // upgrade: a dona cancela o Mensal na Cakto depois que ela assinou o Pro
  const upg = await webhook('subscription_canceled', { id: H.orderId, product: { id: PRODUCT.mensal }, customer: { email: `${H.slug}@example.com` }, sck: H.previewCode });
  const [afterUpg] = await db.get('studios', `id=eq.${H.id}&select=plan_status,pro_until`);
  check('upgrade: cancelar o Mensal de quem já paga o Pro não marca a assinatura como cancelada', afterUpg.plan_status === 'active' && afterUpg.pro_until === afterDup.pro_until, `${upg.json?.message} ${afterUpg.plan_status}`);
  check('com Pro: ficha técnica liberada', (await fichaPut(H, cid, { technical: { formato_olho: 'amendoado' } })).status === 200);
  // cancelamento: continua até o fim do período
  const wc = await buyPro('subscription_canceled', { id: proOrder, paidAt: undefined });
  const [canc] = await db.get('studios', `id=eq.${H.id}&select=pro_until,plan_status`);
  check('Pro cancelado: para de renovar mas continua até o fim do mês pago', wc.json?.result === 'processed' && canc.pro_until === afterDup.pro_until && (await fichaPut(H, cid, { technical: { formato_olho: 'redondo' } })).status === 200, `${wc.json?.message} ${canc.plan_status}`);
  // reembolso: corta na hora, básico continua
  const wr = await buyPro('refund', { id: proOrder });
  const [ref] = await db.get('studios', `id=eq.${H.id}&select=pro_until,paid_until`);
  check('Pro reembolsado: Pro cortado na hora', Date.parse(ref.pro_until) <= Date.now() && isPro403(await fichaPut(H, cid, { technical: { formato_olho: 'caido' } })), `${wr.json?.message} pro_until=${ref.pro_until}`);
  const appAfter = await http('GET', `/app/${H.slug}/agenda`, { jar: H.jar });
  check('Pro reembolsado: o app básico continua abrindo', appAfter.status === 200 && appAfter.text.includes('Abrir menu'));
  const lateCancel = await buyPro('subscription_canceled', { id: proOrder });
  check('Pro reembolsado: cancelamento que chega depois é ignorado', lateCancel.json?.result === 'ignored', lateCancel.json?.message);
  const lateAppr = await buyPro('purchase_approved', { paidAt: new Date(Date.now() + 1000).toISOString() });
  const [stillCut] = await db.get('studios', `id=eq.${H.id}&select=pro_until`);
  check('Pro reembolsado: aprovação atrasada do mesmo pedido não religa o Pro', Date.parse(stillCut.pro_until) <= Date.now(), lateAppr.json?.message);
  // Pro vencido (sem renovar)
  const o2 = orderId('pro2');
  await webhook('purchase_approved', { id: o2, product: { id: PRODUCT.pro }, customer: { email: `${H.slug}@example.com` }, sck: H.previewCode, paidAt: new Date().toISOString() });
  check('Pro comprado de novo: volta a funcionar', (await fichaPut(H, cid, { technical: { formato_olho: 'fundo' } })).status === 200);
  await db.patch('studios', `id=eq.${H.id}`, { pro_until: new Date(Date.now() - 2 * 86400e3).toISOString() });
  check('Pro vencido há 2 dias: ainda dentro da folga de 3 dias (funciona)', (await fichaPut(H, cid, { technical: { formato_olho: 'fundo' } })).status === 200);
  await db.patch('studios', `id=eq.${H.id}`, { pro_until: new Date(Date.now() - 4 * 86400e3).toISOString() });
  check('Pro vencido há 4 dias (passou a folga): ficha bloqueada de novo', isPro403(await fichaPut(H, cid, { technical: { formato_olho: 'fundo' } })));
  const [sheet] = await db.get('client_records', `client_id=eq.${cid}&select=technical`);
  check('Pro vencido: o que já foi salvo na ficha não é apagado', sheet?.technical?.formato_olho === 'fundo', JSON.stringify(sheet));

  // ---------------- com Pro (estúdio cheio F, Pro manual do admin)
  const F = ctx.F;
  if (!F) { note('08', 'estúdio cheio ausente — rode a suíte 06 antes'); return; }
  const [fr] = await db.get('studios', `id=eq.${F.id}&select=manual_pro`);
  check('estúdio cheio: Pro ligado pelo admin', fr.manual_pro === true);
  const fc = (await db.get('clients', `studio_id=eq.${F.id}&select=id,name,whatsapp_digits&order=name&limit=3`));

  // ficha completa
  const t1 = await fichaPut(F, fc[0].id, { technical: { formato_olho: 'amendoado', curvatura_preferida: 'xyz' } });
  check('ficha: opção inexistente → 400', t1.status === 400);
  check('ficha: técnica salva', (await fichaPut(F, fc[0].id, { technical: { formato_olho: 'amendoado', comprimento_predominante: '8-12mm' } })).status === 200);
  const h0 = await fichaPut(F, fc[0].id, { health: { usa_lentes_contato: true } });
  check('ficha: parte sensível sem autorização da cliente → 409', h0.status === 409 && h0.json?.reason === 'no_consent');
  check('ficha: registrar autorização', (await consent(F, fc[0].id, 'POST')).status === 200);
  check('ficha: parte sensível salva com autorização', (await fichaPut(F, fc[0].id, { health: { usa_lentes_contato: true, olhos_sensiveis: false } })).status === 200);
  check('ficha: resposta que não é sim/não → 400', (await fichaPut(F, fc[0].id, { health: { usa_lentes_contato: 'talvez' } })).status === 400);
  check('ficha: as duas abas no mesmo envio → 400', (await fichaPut(F, fc[0].id, { technical: {}, health: {} })).status === 400);
  await consent(F, fc[0].id, 'DELETE');
  const [rec] = await db.get('client_records', `client_id=eq.${fc[0].id}&select=technical,health,consent_at`);
  check('ficha: retirar a autorização apaga a parte sensível e mantém a técnica', rec.consent_at === null && Object.keys(rec.health || {}).length === 0 && rec.technical?.formato_olho === 'amendoado', JSON.stringify(rec));
  if (ctx.H) check('ficha: cliente de outro estúdio → 404', (await fichaPut(F, cid, { technical: { formato_olho: 'redondo' } })).status === 404);
  const fpg = await http('GET', `/app/${F.slug}/clientes/${fc[0].id}/ficha`, { jar: F.jar });
  check('ficha: página abre', fpg.status === 200);

  // relatórios x conta no banco
  const de = spDate(-60), ate = spDate(-1);
  const rows = await db.get('appointments', `studio_id=eq.${F.id}&starts_at=gte.${spInstant(de, '00:00')}&starts_at=lt.${spInstant(spDate(0), '00:00')}&select=status,amount_received&limit=5000`);
  const exp = { total: rows.length, completed: rows.filter((r) => r.status === 'completed').length, canceled: rows.filter((r) => r.status === 'canceled').length, noShows: rows.filter((r) => r.status === 'no_show').length, received: round2(rows.filter((r) => r.status === 'completed').reduce((s, r) => s + Number(r.amount_received || 0), 0)) };
  const rp = await http('GET', `/app/${F.slug}/relatorios?periodo=personalizado&de=${de}&ate=${ate}`, { jar: F.jar });
  const html = rp.text.replace(/<!-- -->/g, '').replace(/&nbsp;| /g, ' ');
  check(`relatórios: recebido no período bate com o banco (${brl(exp.received)})`, html.includes(brl(exp.received)), `esperado ${brl(exp.received)}`);
  check(`relatórios: ${exp.completed} atendimentos concluídos bate com o banco`, html.includes(`${exp.completed} atendimentos concluídos`));
  note('relatórios: conta feita no banco (60 dias)', JSON.stringify(exp));

  // sinal: fluxo inteiro
  check('sinal: ligar sem chave Pix → 400', (await deposit(F, { enabled: true, amount: 30, pixKey: '', deadlineHours: 12 })).status === 400);
  check('sinal: valor acima de R$ 5.000 → 400', (await deposit(F, { enabled: true, amount: 6000, pixKey: 'pix@x.com', deadlineHours: 12 })).status === 400);
  check('sinal: prazo fora de 1–72h → 400', (await deposit(F, { enabled: true, amount: 30, pixKey: 'pix@x.com', deadlineHours: 0 })).status === 400);
  check('sinal: ligar R$ 30,00 / prazo 12h', (await deposit(F, { enabled: true, amount: '30,00', pixKey: 'studiocheio@pix.com', deadlineHours: 12 })).status === 200);
  const fs = await services(F);
  const freeDay = (() => { for (let i = 31; i < 45; i++) { const w = spWeekday(spDate(i)); if (w >= 1 && w <= 5) return spDate(i); } })();
  await setRules(F, { booking_window_days: 90 });
  const bs = await http('POST', '/api/scheduling/book', { ip: newIp(), body: { slug: F.slug, items: [{ service_id: fs[0].id }], starts_at: spInstant(freeDay, '09:00'), client_name: fc[1].name, client_whatsapp: fc[1].whatsapp_digits } });
  check('sinal: agendamento online fica aguardando sinal, com Pix e valor', bs.json?.appointment?.status === 'pending' && bs.json?.deposit?.amount === 30 && bs.json?.deposit?.pixKey === 'studiocheio@pix.com', JSON.stringify(bs.json?.deposit));
  check('sinal: link do WhatsApp para mandar o comprovante', /^https:\/\/wa\.me\/\d+\?text=/.test(bs.json?.deposit?.proofUrl || ''));
  const did = bs.json?.appointment?.id;
  const ap = await http('PATCH', `/api/professional/appointments/${did}`, { jar: F.jar, ip: newIp(), body: { status: 'confirmed' } });
  const [dp] = await db.get('appointments', `id=eq.${did}&select=status,deposit_amount,deposit_paid_at`);
  check('sinal: confirmar marca o sinal como recebido', ap.status === 200 && dp.status === 'confirmed' && Number(dp.deposit_amount) === 30 && dp.deposit_paid_at);
  const mg = await http('GET', bs.json.manageUrl, {});
  check('sinal: página do agendamento da cliente abre', mg.status === 200);
  const manualDep = await http('POST', '/api/professional/appointments', { jar: F.jar, ip: newIp(), body: { slug: F.slug, items: [{ service_id: fs[0].id }], starts_at: spInstant(freeDay, '13:00'), client_id: fc[2].id } });
  check('sinal: agendamento manual da profissional não pede sinal', manualDep.json?.appointment?.status === 'confirmed' && !manualDep.json?.appointment?.deposit_amount);
  check('sinal: desligar', (await deposit(F, { enabled: false, amount: 30, pixKey: 'studiocheio@pix.com', deadlineHours: 12 })).status === 200);

  // fidelidade
  const marked = fs[0].id;
  check('fidelidade: meta fora de 3–30 → 400', (await loyalty(F, { enabled: true, goal: 2, reward: 'Prêmio', serviceIds: [marked] })).status === 400);
  check('fidelidade: sem serviço marcado → 400', (await loyalty(F, { enabled: true, goal: 3, reward: 'Prêmio', serviceIds: [] })).status === 400);
  const fx = ctx.H ? (await services(ctx.H))[0].id : null;
  const lf = await loyalty(F, { enabled: true, goal: 3, reward: 'Manutenção grátis', serviceIds: fx ? [marked, fx] : [marked] });
  const [ls] = await db.get('studios', `id=eq.${F.id}&select=loyalty_enabled,loyalty_goal,loyalty_service_ids,loyalty_started_at`);
  check('fidelidade: ligar (meta 3); serviço de outro estúdio é descartado', lf.status === 200 && ls.loyalty_enabled && ls.loyalty_goal === 3 && ls.loyalty_service_ids.length === 1 && ls.loyalty_service_ids[0] === marked, JSON.stringify(ls));
  // cliente nova: 3 atendimentos do serviço marcado + 1 de outro serviço, concluídos a partir de hoje
  const lc = (await http('POST', '/api/professional/clients', { jar: F.jar, ip: newIp(), body: { slug: F.slug, name: 'Fiel da Silva', whatsapp: '11981239999' } })).json.client.id;
  const other = fs.find((s) => s.id !== marked);
  const slotsDay = (() => { const out = []; for (let i = 46; out.length < 4 && i < 80; i++) { const w = spWeekday(spDate(i)); if (w >= 1 && w <= 5) out.push(spDate(i)); } return out; })();
  // atendimentos "de hoje em diante" concluídos: agendados no futuro e concluídos pela profissional
  const made = [];
  for (const [i, d] of slotsDay.entries()) {
    const r = await http('POST', '/api/professional/appointments', { jar: F.jar, ip: newIp(), body: { slug: F.slug, items: [{ service_id: i < 3 ? marked : other.id }], starts_at: spInstant(d, '15:30'), client_id: lc } });
    made.push(r.json?.appointment?.id);
  }
  check('fidelidade: com 0 selos o prêmio é recusado (409)', (await redeem(F, lc)).status === 409);
  for (const id of made) await http('PATCH', `/api/professional/appointments/${id}`, { jar: F.jar, ip: newIp(), body: { status: 'completed' } });
  const oldRec = await http('POST', `/api/professional/clients/${lc}/records`, { jar: F.jar, ip: newIp(), body: { slug: F.slug, date: spDate(-10), items: [{ service_id: marked }] } });
  check('fidelidade: registro de antes de ligar o cartão existe', oldRec.status === 200);
  const page = await http('GET', `/app/${F.slug}/clientes/${lc}`, { jar: F.jar });
  check('fidelidade: perfil da cliente abre com o cartão', page.status === 200);
  const par = await Promise.all([redeem(F, lc), redeem(F, lc), redeem(F, lc)]);
  const [lu] = await db.get('clients', `id=eq.${lc}&select=loyalty_used`);
  check('fidelidade: 3 selos (serviço marcado, depois de ligar) → prêmio liberado; 3 cliques ao mesmo tempo dão 1 prêmio só', par.filter((r) => r.status === 200).length === 1 && lu.loyalty_used === 3, `${par.map((r) => r.status).join(',')} usado=${lu.loyalty_used}`);
  check('fidelidade: depois do prêmio o cartão zera (novo prêmio recusado)', (await redeem(F, lc)).status === 409);
  check('fidelidade: cliente de outro estúdio → 404', (await redeem(F, cid)).status === 404);
  note('fidelidade', 'serviço não marcado e atendimento registrado antes de ligar não contaram (senão haveria 5 selos e sobra de 2)');
  ctx.loyaltyClient = lc;
  // deixa o estúdio cheio com sinal e fidelidade ligados para a dona olhar
  await deposit(F, { enabled: true, amount: 30, pixKey: 'studiocheio@pix.com', deadlineHours: 12 });
  void adminLogin;
}
