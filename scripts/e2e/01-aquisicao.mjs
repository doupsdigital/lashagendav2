// 01 — Aquisição e compra: prévia, demonstração, webhook da Cakto (todos os eventos).
import { suite, check, note, http, db, Jar, newIp, webhook, orderId, PRODUCT, uniqueName, remember, loginStudio, adminLogin, spDate, sleep } from './lib.mjs';

const DAY = 86400e3;
const monthsAhead = (iso, base = Date.now()) => (new Date(iso).getTime() - base) / (30.44 * DAY);

export default async function run(ctx) {
  suite('01 Aquisição e compra');

  // ---- prévia: validação do nome
  const bad = ['', 'a', 'http://site.com', 'ana@site', 'Ana 12345', 'x'.repeat(61), '12'];
  const badRes = await Promise.all(bad.map((name) => http('POST', '/api/preview/create', { ip: newIp(), body: { name } })));
  check('prévia: nomes inválidos são recusados (400 invalid_name)', badRes.every((r) => r.status === 400 && r.json?.code === 'invalid_name'), badRes.map((r) => r.status).join(','));

  // ---- prévia válida
  const jar = new Jar();
  const ip = newIp();
  const name = uniqueName('Prévia');
  const p1 = await http('POST', '/api/preview/create', { jar, ip, body: { name } });
  check('prévia: criada com sucesso', p1.status === 200 && p1.json?.success, `${p1.status} ${p1.json?.message || ''}`);
  note('prévia: tempo de criação', `${p1.ms} ms`);
  const [pv] = await db.get('studios', `slug=eq.${p1.json.slug}&select=id,plan_status,preview_expires_at,preview_code`);
  remember('studios', pv.id);
  const hours = (new Date(pv.preview_expires_at).getTime() - Date.now()) / 3600e3;
  check('prévia: fica como "preview" e vence em ~24h', pv.plan_status === 'preview' && hours > 23 && hours <= 24.1, `${pv.plan_status} ${hours.toFixed(2)}h`);
  check('prévia: o código devolvido bate com o do banco', pv.preview_code === p1.json.previewCode);
  check('prévia: ganha os serviços de exemplo', (await db.count('services', `studio_id=eq.${pv.id}`)) >= 5);
  check('prévia: resposta NÃO traz o edit_token', !JSON.stringify(p1.json).includes('edit_token'));

  const p2 = await http('POST', '/api/preview/create', { jar, ip, body: { name } });
  check('prévia: mesmo nome com a mesma sessão reaproveita a prévia', p2.json?.reused === true && p2.json?.slug === p1.json.slug);
  // Mesmo nome sem a sessão: o link ganha a 3ª palavra do nome; esgotadas as palavras → "já existe".
  const p3 = await http('POST', '/api/preview/create', { ip: newIp(), body: { name } });
  if (p3.json?.slug) { const [r3] = await db.get('studios', `slug=eq.${p3.json.slug}&select=id`); if (r3) remember('studios', r3.id); }
  check('prévia: mesmo nome sem a sessão → cria com o link mais longo (3ª palavra)', p3.status === 200 && p3.json?.slug !== p1.json.slug && p3.json?.slug.startsWith(p1.json.slug), `${p3.status} ${p3.json?.slug}`);
  const p4 = await http('POST', '/api/preview/create', { ip: newIp(), body: { name } });
  check('prévia: mesmo nome de novo, palavras esgotadas → "já existe" (409 slug_taken)', p4.status === 409 && p4.json?.code === 'slug_taken', `${p4.status} ${p4.json?.code}`);

  // estilo da prévia
  const st = await http('POST', '/api/preview/style', { jar, ip, body: { theme: 'luxury', layout: 'classico' } });
  const [pvStyle] = await db.get('studios', `id=eq.${pv.id}&select=theme_variant,layout_model`);
  check('prévia: trocar tema e modelo grava no estúdio', st.status === 200 && pvStyle.theme_variant === 'luxury' && pvStyle.layout_model === 'classico', `${st.status} ${JSON.stringify(pvStyle)}`);
  const stNo = await http('POST', '/api/preview/style', { ip: newIp(), body: { theme: 'rose' } });
  check('prévia: trocar tema sem a sessão da prévia não funciona', stNo.status >= 400, String(stNo.status));

  // demonstração do agendamento na prévia (não grava nada)
  const [svc] = await db.get('services', `studio_id=eq.${pv.id}&bookable=eq.true&select=id,duration_minutes&limit=1`);
  let demoSlot = null;
  for (let d = 1; d <= 6 && !demoSlot; d++) {
    const av = await http('GET', `/api/scheduling/availability?slug=${p1.json.slug}&date=${spDate(d)}&service_id=${svc.id}`, { ip: newIp() });
    if (av.json?.slots?.length) demoSlot = av.json.slots[0];
  }
  check('prévia: a demonstração mostra horários livres', Boolean(demoSlot));
  if (demoSlot) {
    const bk = await http('POST', '/api/scheduling/book', { ip: newIp(), body: { slug: p1.json.slug, items: [{ service_id: svc.id }], starts_at: demoSlot.startsAt, client_name: 'Cliente Demo', client_whatsapp: '11987654321' } });
    check('prévia: agendar na demonstração responde "demo" e não grava', bk.json?.demo === true && (await db.count('appointments', `studio_id=eq.${pv.id}`)) === 0, `${bk.status} demo=${bk.json?.demo}`);
  }

  // status da ativação antes de pagar
  const as1 = await http('GET', '/api/preview/activation-status', { jar });
  check('ativação: antes de pagar → "pending"', as1.json?.status === 'pending', JSON.stringify(as1.json));
  const asNo = await http('GET', '/api/preview/activation-status', {});
  check('ativação: sem sessão da prévia → "no_session"', asNo.json?.status === 'no_session');

  // ---- limite de prévias por IP (5 por hora)
  const ipLimit = newIp();
  const lim = [];
  for (let i = 0; i < 6; i++) lim.push(await http('POST', '/api/preview/create', { ip: ipLimit, body: { name: uniqueName('Limite') } }));
  for (const r of lim) if (r.json?.slug) { const [row] = await db.get('studios', `slug=eq.${r.json.slug}&select=id`); if (row) remember('studios', row.id); }
  check('prévia: a 6ª do mesmo IP em 1h é bloqueada (429)', lim.slice(0, 5).every((r) => r.status === 200) && lim[5].status === 429, lim.map((r) => r.status).join(','));

  // ---- duas prévias com o MESMO nome ao mesmo tempo
  const raceName = uniqueName('Corrida');
  const race = await Promise.all([0, 1, 2].map(() => http('POST', '/api/preview/create', { ip: newIp(), body: { name: raceName } })));
  for (const r of race) if (r.json?.slug) { const [row] = await db.get('studios', `slug=eq.${r.json.slug}&select=id`); if (row) remember('studios', row.id); }
  const raceOk = race.filter((r) => r.status === 200).length;
  check('prévia: 3 pedidos com o mesmo nome ao mesmo tempo → 1 cria, os outros recebem "já existe" (sem erro 500)', raceOk === 1 && race.every((r) => r.status === 200 || r.status === 409), race.map((r) => `${r.status}:${r.json?.code || ''}`).join(','));

  // ---- webhook: segurança e filtros
  const wBad = await webhook('purchase_approved', { id: orderId(), product: { id: PRODUCT.mensal } }, { secret: 'errada' });
  check('webhook: senha errada → 401', wBad.status === 401);
  const wOut = await webhook('purchase_approved', { id: orderId(), product: { id: 'produto-de-outro-projeto' }, sck: pv.preview_code });
  check('webhook: produto fora do mapa é ignorado', wOut.json?.result === 'ignored');
  const wOther = await webhook('pix_gerado', { id: orderId(), product: { id: PRODUCT.mensal } });
  check('webhook: evento que não muda acesso é ignorado', wOther.json?.result === 'ignored');
  const [pvStill] = await db.get('studios', `id=eq.${pv.id}&select=plan_status`);
  check('webhook: nada disso ativou a prévia', pvStill.plan_status === 'preview');

  // ---- compra aprovada com sck (o caminho principal)
  const oid = orderId('compra');
  const email = `${p1.json.slug}@example.com`;
  const purchase = { id: oid, product: { id: PRODUCT.mensal }, customer: { name, email, phone: '11991234567' }, sck: pv.preview_code, subscription: { id: `assin-${oid}` }, paidAt: new Date().toISOString() };
  const w1 = await webhook('purchase_approved', purchase);
  check('compra: aprovada → processada', w1.json?.result === 'processed', w1.json?.message);
  check('compra: tenta mandar o e-mail de acesso (aqui sem chave, então registra a falha)', /e-mail/.test(w1.json?.message || ''), w1.json?.message);
  const [act] = await db.get('studios', `id=eq.${pv.id}&select=plan_status,paid_until,cakto_plan,app_short_code,billing_email,cakto_subscription_ref,preview_expires_at,whatsapp`);
  check('compra: estúdio ativo, plano mensal, sem data de prévia', act.plan_status === 'active' && act.cakto_plan === 'mensal' && act.preview_expires_at === null);
  const m1 = monthsAhead(act.paid_until);
  check('compra: pago até ~1 mês', m1 > 0.9 && m1 < 1.1, m1.toFixed(2));
  check('compra: ganha código curto de acesso, e-mail e assinatura gravados', Boolean(act.app_short_code) && act.billing_email === email && act.cakto_subscription_ref === `assin-${oid}`);
  check('compra: WhatsApp da compradora vira o do estúdio (estava vazio)', Boolean(act.whatsapp));
  const [ev] = await db.get('cakto_events', `cakto_order_id=eq.${oid}&select=result,payload&order=received_at.desc&limit=1`);
  check('compra: evento registrado em cakto_events SEM a senha', ev?.result === 'processed' && !JSON.stringify(ev.payload).includes(process.env.CAKTO_WEBHOOK_SECRET));

  const as2 = await http('GET', '/api/preview/activation-status', { jar });
  check('ativação: depois de pagar → "active", com o caminho do app', as2.json?.status === 'active' && typeof as2.json?.redirectTo === 'string', JSON.stringify(as2.json));
  const appAfter = await http('GET', `/app/${p1.json.slug}/inicio`, { jar });
  check('ativação: a sessão da prévia já abre o app logado (sem pedir login)', appAfter.status === 200 && appAfter.text.includes('Abrir menu'), String(appAfter.status));

  const w2 = await webhook('purchase_approved', purchase);
  const [act2] = await db.get('studios', `id=eq.${pv.id}&select=paid_until`);
  check('compra: o mesmo aviso de novo é ignorado (não soma mais 1 mês)', w2.json?.result === 'ignored' && act2.paid_until === act.paid_until, w2.json?.message);

  // renovação (mesma assinatura, pedido novo, sem sck)
  const ren = await webhook('subscription_renewed', { id: orderId('renova'), product: { id: PRODUCT.mensal }, customer: { name, email }, subscription: { id: `assin-${oid}` }, paidAt: new Date().toISOString() });
  const [act3] = await db.get('studios', `id=eq.${pv.id}&select=paid_until,plan_status`);
  const m3 = monthsAhead(act3.paid_until);
  check('renovação: acha o estúdio pela assinatura e soma +1 mês (≈2 meses)', ren.json?.result === 'processed' && m3 > 1.9 && m3 < 2.1, `${ren.json?.message} → ${m3.toFixed(2)}`);

  // ---- dois avisos IGUAIS ao mesmo tempo (corrida no "já processado")
  const name2 = uniqueName('Duplo');
  const pd = await http('POST', '/api/preview/create', { ip: newIp(), body: { name: name2 } });
  const [pdRow] = await db.get('studios', `slug=eq.${pd.json.slug}&select=id`);
  remember('studios', pdRow.id);
  const oidD = orderId('duplo');
  const dup = { id: oidD, product: { id: PRODUCT.mensal }, customer: { name: name2, email: `${pd.json.slug}@example.com` }, sck: pd.json.previewCode, subscription: { id: `assin-${oidD}` }, paidAt: new Date().toISOString() };
  const par = await Promise.all([webhook('purchase_approved', dup), webhook('purchase_approved', dup), webhook('purchase_approved', dup)]);
  const [dRow] = await db.get('studios', `id=eq.${pdRow.id}&select=paid_until`);
  const md = monthsAhead(dRow.paid_until);
  const processed = par.filter((r) => r.json?.result === 'processed').length;
  check('webhook em paralelo: 3 avisos iguais ao mesmo tempo somam só 1 mês', md < 1.1, `processados=${processed}, pago até ≈${md.toFixed(2)} meses`);
  check('webhook em paralelo: só 1 dos 3 avisos iguais é processado (sem e-mail/Telegram em dobro)', processed === 1, `processados=${processed}`);
  ctx.dupWebhook = { processed, months: md };

  // ---- anual
  const nA = uniqueName('Anual');
  const pa = await http('POST', '/api/preview/create', { ip: newIp(), body: { name: nA } });
  const [paRow] = await db.get('studios', `slug=eq.${pa.json.slug}&select=id`);
  remember('studios', paRow.id);
  const oidA = orderId('anual');
  const wa = await webhook('purchase_approved', { id: oidA, product: { id: PRODUCT.anual }, customer: { name: nA, email: `${pa.json.slug}@example.com` }, sck: pa.json.previewCode, paidAt: new Date().toISOString() });
  const [aRow] = await db.get('studios', `id=eq.${paRow.id}&select=paid_until,cakto_plan`);
  const ma = monthsAhead(aRow.paid_until);
  check('anual: ativa com ~12 meses e plano "anual"', wa.json?.result === 'processed' && aRow.cakto_plan === 'anual' && ma > 11.8 && ma < 12.2, `${wa.json?.message} ${ma.toFixed(2)}`);

  // ---- compra sem prévia (sem sck): cria o catálogo
  const nS = uniqueName('Semprevia');
  const oidS = orderId('sem');
  const ws = await webhook('purchase_approved', { id: oidS, product: { id: PRODUCT.mensal }, customer: { name: nS, email: `sem-${oidS}@example.com` }, paidAt: new Date().toISOString() });
  const [sRow] = await db.get('studios', `cakto_order_id=eq.${oidS}&select=id,slug,plan_status,owner_name`);
  if (sRow) remember('studios', sRow.id);
  check('compra sem prévia: cria o catálogo ativo com o nome da compradora', ws.json?.result === 'processed' && sRow?.plan_status === 'active' && sRow?.owner_name === nS, ws.json?.message);

  // compra sem prévia com nome que já existe → usa sufixo
  const oidS2 = orderId('sem2');
  const ws2 = await webhook('purchase_approved', { id: oidS2, product: { id: PRODUCT.mensal }, customer: { name: nS, email: `sem2-${oidS2}@example.com` }, paidAt: new Date().toISOString() });
  const [s2Row] = await db.get('studios', `cakto_order_id=eq.${oidS2}&select=id,slug`);
  if (s2Row) remember('studios', s2Row.id);
  check('compra sem prévia com nome repetido: cria com outro link', ws2.json?.result === 'processed' && s2Row && s2Row.slug !== sRow?.slug, `${ws2.json?.message} ${s2Row?.slug}`);

  // ---- cancelamento, recusa, reembolso, chargeback, aprovação atrasada
  const life = await (async () => {
    const n = uniqueName('Ciclo');
    const pp = await http('POST', '/api/preview/create', { ip: newIp(), body: { name: n } });
    const [r] = await db.get('studios', `slug=eq.${pp.json.slug}&select=id`);
    remember('studios', r.id);
    const o = orderId('ciclo');
    await webhook('purchase_approved', { id: o, product: { id: PRODUCT.mensal }, customer: { name: n, email: `${pp.json.slug}@example.com` }, sck: pp.json.previewCode, subscription: { id: `assin-${o}` }, paidAt: new Date().toISOString() });
    return { id: r.id, slug: pp.json.slug, order: o, sub: `assin-${o}` };
  })();
  const lifeJar = await loginStudio(life.slug);
  const [before] = await db.get('studios', `id=eq.${life.id}&select=paid_until`);
  const wc = await webhook('subscription_canceled', { id: life.order, product: { id: PRODUCT.mensal }, subscription: { id: life.sub } });
  const [afterC] = await db.get('studios', `id=eq.${life.id}&select=plan_status,paid_until`);
  check('cancelou: plano "cancelado" mas continua pago até a mesma data', wc.json?.result === 'processed' && afterC.plan_status === 'canceled' && afterC.paid_until === before.paid_until, wc.json?.message);
  const appC = await http('GET', `/app/${life.slug}/agenda`, { jar: lifeJar });
  check('cancelou: o app continua abrindo até o fim do período pago', appC.status === 200 && !/Seu acesso venceu|renovar/i.test(appC.text.slice(0, 200000)) , String(appC.status));
  const wr = await webhook('subscription_renewal_refused', { id: orderId('recusa'), product: { id: PRODUCT.mensal }, subscription: { id: life.sub } });
  const [afterR] = await db.get('studios', `id=eq.${life.id}&select=plan_status`);
  check('renovação recusada: fica "suspenso" (a data decide quando sai do ar)', afterR.plan_status === 'suspended' || wr.json?.result === 'ignored', `${wr.json?.result} ${wr.json?.message} → ${afterR.plan_status}`);
  const wf = await webhook('refund', { id: life.order, product: { id: PRODUCT.mensal } });
  const [afterF] = await db.get('studios', `id=eq.${life.id}&select=plan_status,paid_until`);
  check('reembolso: corta o acesso na hora (achado pelo número do pedido)', wf.json?.result === 'processed' && afterF.plan_status === 'canceled' && new Date(afterF.paid_until).getTime() < Date.now() - 3 * DAY, wf.json?.message);
  const late = await webhook('purchase_approved', { id: life.order, product: { id: PRODUCT.mensal }, subscription: { id: life.sub }, paidAt: new Date(Date.now() - 60000).toISOString() });
  const [afterL] = await db.get('studios', `id=eq.${life.id}&select=plan_status`);
  check('aprovação atrasada de pedido reembolsado: ignorada', late.json?.result === 'ignored' && afterL.plan_status === 'canceled', late.json?.message);
  ctx.lapsed = { ...life, jar: lifeJar };

  const nCb = uniqueName('Estorno');
  const pcb = await http('POST', '/api/preview/create', { ip: newIp(), body: { name: nCb } });
  const [cbRow] = await db.get('studios', `slug=eq.${pcb.json.slug}&select=id`);
  remember('studios', cbRow.id);
  const oCb = orderId('cb');
  await webhook('purchase_approved', { id: oCb, product: { id: PRODUCT.mensal }, customer: { name: nCb, email: `${pcb.json.slug}@example.com` }, sck: pcb.json.previewCode, paidAt: new Date().toISOString() });
  const wcb = await webhook('chargeback', { id: oCb, product: { id: PRODUCT.mensal } });
  const [cbAfter] = await db.get('studios', `id=eq.${cbRow.id}&select=plan_status`);
  check('chargeback: corta o acesso', wcb.json?.result === 'processed' && cbAfter.plan_status === 'canceled', wcb.json?.message);

  const orphan = await webhook('refund', { id: orderId('orfao'), product: { id: PRODUCT.mensal } });
  check('reembolso de pedido desconhecido: vira erro registrado (para conferir à mão), sem quebrar', orphan.json?.result === 'error' && orphan.status === 200, `${orphan.status} ${orphan.json?.message}`);

  // ---- admin
  const admin = await adminLogin();
  ctx.admin = admin;
  for (const p of ['/admin', '/admin/catalogos', '/admin/numeros', '/admin/cakto']) {
    const r = await http('GET', p, { jar: admin });
    check(`admin: ${p} abre logado`, r.status === 200, String(r.status));
  }
  const list = await http('GET', '/api/admin/catalogs-list', { jar: admin });
  check('admin: lista de catálogos inclui o estúdio comprado', list.status === 200 && JSON.stringify(list.json).includes(p1.json.slug), String(list.status));

  ctx.bought = { id: pv.id, slug: p1.json.slug, jar };
}
