// 12 — Teste grátis de 7 dias: começar, usar, acabar, assinar durante e depois. Precisa de TESTE_GRATIS_ATIVO ligado.
import { suite, check, note, http, db, newIp, setHours, setRules, STD_HOURS, services, spDate, spWeekday, spInstant, webhook, orderId, PRODUCT, remember, adminLogin, uniqueName, signedSession, sleep, Jar, BASE } from './lib.mjs';

const DAY = 86400e3;
const COLS = 'id,slug,plan_status,paid_until,pro_until,trial_started_at,trial_phone,whatsapp,billing_email,preview_expires_at,app_short_code,preview_code';
const days = (iso) => (Date.parse(iso) - Date.now()) / DAY;
let phoneSeq = Math.floor(Math.random() * 9_000_000);
const newPhone = () => `(11) 9${String(10_000_000 + (phoneSeq += 1)).replace(/(\d{4})(\d{4})/, '$1-$2')}`;

async function preview(first, origin) {
  const jar = new Jar();
  const r = await http('POST', '/api/preview/create', { jar, ip: newIp(), body: { name: uniqueName(first), origin } });
  if (!r.json?.success) throw new Error(`prévia falhou: ${r.status} ${r.json?.message}`);
  const [row] = await db.get('studios', `slug=eq.${r.json.slug}&select=id,slug,preview_code`);
  remember('studios', row.id);
  return { ...row, jar, email: `${row.slug}@example.com`, phone: newPhone() };
}
const start = (S, over = {}) => http('POST', '/api/preview/start-trial', { jar: S.jar, ip: newIp(), body: { email: S.email, whatsapp: S.phone, ...over } });
const read = async (S) => (await db.get('studios', `id=eq.${S.id}&select=${COLS}`))[0];
const activation = (jar) => http('GET', '/api/preview/activation-status', { jar, ip: newIp() });
const pay = (S, product = PRODUCT.mensal, event = 'purchase_approved') => {
  const id = orderId('compra');
  return webhook(event, { id, product: { id: product }, customer: { name: 'Ana', email: S.email }, sck: S.preview_code, subscription: { id: `assin-${id}` }, paidAt: new Date().toISOString() });
};

export default async function run(ctx) {
  suite('12 Teste grátis');
  const tg = ctx.telegram;
  const lastTg = () => tg?.[tg.length - 1]?.text || '';

  // ---- origem do anúncio: prévia → teste → assinatura
  const ad = { utm_source: 'meta', utm_campaign: `[E2E] Prévias ${Date.now()}`, utm_term: 'conjunto', utm_content: '03-avisos' };
  const O = await preview('Origem', { ...ad, fbclid: 'IwAR_teste-1', outro: 'x', utm_medium: 7 });
  const originOf = async () => (await db.get('studios', `id=eq.${O.id}&select=ad_origin,preview_log_id`))[0];
  const logOf = async (id) => (await db.get('preview_log', `id=eq.${id}&select=origin,trial_at,paid_at`))[0];
  const same = (x, y) => JSON.stringify(Object.entries(x || {}).sort()) === JSON.stringify(Object.entries(y).sort());
  const o = await originOf();
  check('origem: estúdio guarda anúncio e clique, só o que é conhecido', same(o.ad_origin, { ...ad, fbclid: 'IwAR_teste-1' }), JSON.stringify(o.ad_origin));
  const l0 = await logOf(o.preview_log_id);
  check('origem: registro guarda o anúncio, sem o clique', same(l0?.origin, ad) && !l0.trial_at && !l0.paid_at, JSON.stringify(l0));
  await start(O);
  const l1 = await logOf(o.preview_log_id);
  check('origem: teste começado fica marcado', Boolean(l1.trial_at) && !l1.paid_at);
  const oApp = await http('GET', `/app/${O.slug}/inicio`, { jar: O.jar });
  if (process.env.NEXT_PUBLIC_CAKTO_CHECKOUT_MENSAL) {
    const href = ((oApp.text.split('data-trial-banner')[1] || '').match(/href="([^"]+)"/)?.[1] || '').replaceAll('&amp;', '&');
    const q = new URL(href).searchParams;
    check('origem: botão do app leva o anúncio e o clique à Cakto', q.get('sck') === O.preview_code && q.get('utm_content') === '03-avisos' && q.get('utm_campaign') === ad.utm_campaign && q.get('fbclid') === 'IwAR_teste-1', href);
  }
  check('origem: app continua sem pixel', oApp.status === 200 && !/fbevents|connect\.facebook/.test(oApp.text));
  await pay(O);
  const l2 = await logOf(o.preview_log_id);
  check('origem: primeira assinatura fica marcada', Boolean(l2.paid_at));
  await pay(O);
  check('origem: renovação não muda a marca', (await logOf(o.preview_log_id)).paid_at === l2.paid_at);
  const oPaid = await http('GET', `/app/${O.slug}/inicio`, { jar: O.jar });
  check('origem: depois de pagar, o anúncio sai dos links', oPaid.status === 200 && !oPaid.text.includes('IwAR_teste-1'));
  const nums = await http('GET', '/admin/numeros', { jar: await adminLogin() });
  const line = (nums.text.split('data-admin-ads')[1] || '').split('</section>')[0];
  check('origem: Números mostra o anúncio', line.includes(ad.utm_campaign) && line.includes('03-avisos'), String(nums.status));

  // ---- começar
  const A = await preview('Testa');
  for (const [label, over, field] of [
    ['e-mail errado', { email: 'ana@' }, 'email'],
    ['sem WhatsApp', { whatsapp: '' }, 'whatsapp'],
    ['telefone fixo', { whatsapp: '(11) 3333-4444' }, 'whatsapp'],
  ]) {
    const r = await start(A, over);
    check(`${label}: recusa e aponta o campo`, r.status === 400 && r.json?.field === field, `${r.status} ${r.json?.code}`);
  }
  check('sem prévia neste navegador: recusa', (await start({ ...A, jar: new Jar() })).json?.code === 'preview_expired');
  check('recusas não mexeram na prévia', (await read(A)).plan_status === 'preview');

  const n0 = tg?.length;
  const [r1, r2] = await Promise.all([start(A), start(A)]);
  const a = await read(A);
  check('dois toques juntos: os dois entram no app', [r1, r2].every((r) => r.json?.redirectTo === `/app/${A.slug}/primeiros-passos`), `${r1.status} ${r1.json?.code} / ${r2.status} ${r2.json?.code}`);
  check('vira teste de 7 dias, com contato e código curto', a.plan_status === 'trial' && days(a.paid_until) > 6.99 && days(a.paid_until) <= 7 && a.billing_email === A.email && /^55119\d{8}$/.test(a.whatsapp) && a.trial_phone === a.whatsapp && a.preview_expires_at === null && Boolean(a.app_short_code) && Boolean(a.trial_started_at), `${a.plan_status} ${a.paid_until}`);
  if (tg) check('Telegram: avisa uma vez só que o teste começou', tg.length === n0 + 1 && lastTg().includes('Começou o teste grátis'), String(tg.length - n0));
  const again = await start(A, { email: 'x', whatsapp: '' });
  check('tocar de novo depois: só entra, sem reiniciar os dias', again.json?.success && (await read(A)).paid_until === a.paid_until);

  // ---- usar
  const app = await http('GET', `/app/${A.slug}/primeiros-passos`, { jar: A.jar });
  check('app abre logado, com a faixa do teste', app.status === 200 && app.text.includes('data-trial-banner="live"') && app.text.includes('faltam 7 dias'), String(app.status));
  const cta = (app.text.split('data-trial-banner')[1] || '').match(/href="([^"]+)"/)?.[1] || '';
  if (process.env.NEXT_PUBLIC_CAKTO_CHECKOUT_MENSAL) check('faixa: o botão abre a Cakto com o código do estúdio', cta.startsWith(process.env.NEXT_PUBLIC_CAKTO_CHECKOUT_MENSAL) && cta.includes(`sck=${a.preview_code}`), cta);
  else check('faixa: sem link da Cakto no ambiente, o botão cai no WhatsApp do suporte', cta.startsWith('https://wa.me/'), cta);
  const ini = await http('GET', `/app/${A.slug}/inicio`, { jar: A.jar });
  check('Início: cartão do teste com o caminho para assinar', ini.status === 200 && ini.text.includes('Gostei, quero ativar') && ini.text.includes(a.preview_code), String(ini.status));
  await setHours(A, STD_HOURS);
  await setRules(A, { booking_mode: 'auto', min_notice_minutes: 0 });
  const [svc] = await services(A);
  const day = [3, 4, 5, 6, 7, 8].map((i) => spDate(i)).find((d) => spWeekday(d) >= 1 && spWeekday(d) <= 5);
  const avail = () => http('GET', `/api/scheduling/availability?slug=${A.slug}&service_id=${svc.id}&date=${day}`, { ip: newIp() });
  const book = (hhmm, phone) => http('POST', '/api/scheduling/book', { ip: newIp(), body: { slug: A.slug, items: [{ service_id: svc.id }], starts_at: spInstant(day, hhmm), client_name: 'Cliente Teste', client_whatsapp: phone } });
  const bk = await book('09:00', '11981230201');
  check('cliente agenda de verdade (não é demonstração)', bk.json?.success && (await db.count('appointments', `studio_id=eq.${A.id}`)) === 1, `${bk.status} ${bk.json?.message || ''}`);
  const write = () => http('POST', '/api/professional/clients', { jar: A.jar, ip: newIp(), body: { slug: A.slug, name: `Teste ${Date.now()}` } });
  check('ela salva no app', (await write()).status === 200);
  const dep = await http('PUT', '/api/professional/deposit', { jar: A.jar, ip: newIp(), body: { slug: A.slug, enabled: true, amount: 30, pixKey: 'pix@teste.com', deadlineHours: 12 } });
  const loy = await http('PUT', '/api/professional/loyalty', { jar: A.jar, ip: newIp(), body: { slug: A.slug, enabled: true, goal: 5, reward: 'Manutenção grátis', serviceIds: [svc.id] } });
  check('recursos do Pro não liberam no teste', dep.status === 403 && loy.status === 403, `${dep.status} ${loy.status}`);
  // Limite de 40 fotos: completa a pasta direto no storage e tenta mais uma.
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  const [{ edit_token }] = await db.get('studios', `id=eq.${A.id}&select=edit_token`);
  const upload = async () => {
    const fd = new FormData();
    fd.append('slug', A.slug);
    fd.append('edit_token', edit_token);
    fd.append('file', new Blob([png], { type: 'image/png' }), 'a.png');
    const r = await fetch(`${BASE}/api/catalog/upload`, { method: 'POST', body: fd, headers: { 'x-forwarded-for': newIp() } });
    return { status: r.status, json: await r.json().catch(() => null) };
  };
  const up1 = await upload();
  check('foto no teste: envia', up1.status === 200, `${up1.status} ${up1.json?.message}`);
  const store = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/catalog-assets`;
  const auth = { Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`, apikey: process.env.SUPABASE_SERVICE_ROLE_KEY };
  const fill = Array.from({ length: 39 }, (_, i) => `${A.slug}/e2e-${i}.png`);
  try {
    await Promise.all(fill.map((p) => fetch(`${store}/${p}`, { method: 'POST', headers: { ...auth, 'content-type': 'image/png' }, body: png })));
    const up2 = await upload();
    check('foto 41 no teste: recusa e fala do limite', up2.status === 403 && /40 fotos/.test(up2.json?.message || ''), `${up2.status} ${up2.json?.message}`);
  } finally {
    const mine = up1.json?.url ? [`${A.slug}/${up1.json.url.split('/').pop()}`] : [];
    await fetch(store, { method: 'DELETE', headers: { ...auth, 'content-type': 'application/json' }, body: JSON.stringify({ prefixes: [...fill, ...mine] }) });
  }
  check('/ativando: teste ainda é "aguardando pagamento"', (await activation(A.jar)).json?.status === 'pending');
  const appOnly = new Jar();
  appOnly.set('sm_pro_session', signedSession(A.slug));
  check('/ativando sem o cookie da prévia: reconhece pela sessão do app', (await activation(appOnly)).json?.status === 'pending');
  const stale = new Jar();
  stale.set('sm_pro_session', signedSession(A.slug));
  stale.set('sm_preview', 'invalido.1.x');
  check('/ativando com cookie de prévia inválido: idem', (await activation(stale)).json?.status === 'pending');

  // ---- um teste por WhatsApp e por e-mail
  const B = await preview('Repete');
  const dupPhone = await start(B, { whatsapp: A.phone });
  check('mesmo WhatsApp: recusa', dupPhone.status === 409 && dupPhone.json?.code === 'already_used' && dupPhone.json?.field === 'whatsapp', `${dupPhone.status} ${dupPhone.json?.code}`);
  const dupMail = await start(B, { email: A.email.toUpperCase() });
  check('mesmo e-mail (maiúsculas): recusa', dupMail.status === 409 && dupMail.json?.field === 'email', `${dupMail.status} ${dupMail.json?.code}`);
  check('a segunda prévia continua prévia', (await read(B)).plan_status === 'preview');
  await db.patch('studios', `id=eq.${B.id}`, { preview_expires_at: new Date(Date.now() - 60e3).toISOString() });
  check('prévia vencida: pede para criar de novo', (await start(B)).json?.code === 'preview_expired');

  // ---- admin
  const adm = await adminLogin();
  const num = await http('GET', '/admin/numeros', { jar: adm });
  check('admin: Números mostra os testes', num.status === 200 && num.text.includes('Em teste grátis'), String(num.status));
  const ent = await http('GET', `/admin/entregar/${A.slug}`, { jar: adm });
  check('admin: mensagem de acesso fala do teste, não de assinatura', ent.text.includes('Seu teste grátis começou') && !ent.text.includes('Sua assinatura foi confirmada'));

  // ---- cobrança recusada ou cancelada não encerra o teste
  for (const event of ['subscription_canceled', 'subscription_renewal_refused']) {
    await pay(A, PRODUCT.mensal, event);
    check(`${event} durante o teste: nada muda`, (await read(A)).plan_status === 'trial');
  }

  // ---- assinou com 5 dias sobrando
  await db.patch('studios', `id=eq.${A.id}`, { trial_started_at: new Date(Date.now() - 2 * DAY).toISOString(), paid_until: new Date(Date.now() + 5 * DAY).toISOString() });
  const p1 = await pay(A);
  const a2 = await read(A);
  check('assinou no 3º dia: ativa como venda nova', p1.json?.message?.startsWith('ativado (mensal)') && a2.plan_status === 'active', p1.json?.message);
  check('os 5 dias que sobravam somam ao mês', days(a2.paid_until) > 32.5 && days(a2.paid_until) < 36.5, String(days(a2.paid_until)));
  check('fica marcado que veio do teste', Boolean(a2.trial_started_at) && Boolean(a2.trial_phone));
  if (tg) check('Telegram: venda avisa "veio do teste, dia 3"', lastTg().includes('Nova assinatura') && lastTg().includes('veio do teste, dia 3'), lastTg());
  check('/ativando: agora confirma', (await activation(A.jar)).json?.status === 'active');
  check('/ativando só com a sessão do app: confirma', (await activation(appOnly)).json?.status === 'active');
  const after = await http('GET', `/app/${A.slug}/inicio`, { jar: A.jar });
  check('faixa do teste some depois de pagar', after.status === 200 && !after.text.includes('data-trial-banner'));

  // ---- segundo toque em momentos diferentes do primeiro
  const races = await Promise.all([0, 40, 80, 120, 180, 250, 350, 500].map(async (ms) => {
    const S = await preview(`Toque${String.fromCharCode(97 + (ms % 26))}`);
    const both = await Promise.all([start(S), sleep(ms).then(() => start(S))]);
    return both.every((r) => r.json?.success) ? '' : `${ms}ms: ${both.map((r) => r.json?.code || 'ok')}`;
  }));
  check('segundo toque de 0 a 500 ms depois: sempre entra', races.every((r) => !r), races.filter(Boolean).join(' | '));

  // ---- acabou sem assinar
  const C = await preview('Acaba');
  await start(C);
  await setHours(C, STD_HOURS);
  const [csvc] = await services(C);
  const cAvail = () => http('GET', `/api/scheduling/availability?slug=${C.slug}&service_id=${csvc.id}&date=${day}`, { ip: newIp() });
  check('preparo: agenda aberta no teste', (await cAvail()).json?.slots?.length > 0);
  await db.patch('studios', `id=eq.${C.id}`, { trial_started_at: new Date(Date.now() - 7 * DAY - 60e3).toISOString(), paid_until: new Date(Date.now() - 60e3).toISOString() });
  check('acabou há 1 minuto: catálogo para de agendar (sem folga)', (await cAvail()).status === 400);
  const cw = await http('POST', '/api/professional/clients', { jar: C.jar, ip: newIp(), body: { slug: C.slug, name: 'Nova' } });
  check('acabou: não salva, com mensagem de teste', cw.status === 403 && cw.json?.code === 'access_lapsed' && /teste acabou/i.test(cw.json?.message || ''), `${cw.status} ${cw.json?.message}`);
  const cini = await http('GET', `/app/${C.slug}/inicio`, { jar: C.jar });
  check('acabou: app abre para consulta com "Seu teste acabou"', cini.status === 200 && cini.text.includes('data-trial-banner="ended"') && cini.text.includes('Seu teste acabou'), String(cini.status));
  check('acabou: catálogo público abre sem erro', (await http('GET', `/c/${C.slug}`, {})).status === 200);
  check('acabou: tocar em testar de novo não dá mais dias', (await start(C)).json?.success && days((await read(C)).paid_until) < 0);

  // ---- assinou depois do fim
  const p2 = await pay(C);
  const c2 = await read(C);
  check('assinou depois do fim: 1 mês a partir de hoje, agenda volta', p2.json?.ok && c2.plan_status === 'active' && days(c2.paid_until) > 27.5 && days(c2.paid_until) < 31.5 && (await cAvail()).json?.slots?.length > 0, `${p2.json?.message}`);

  // ---- foi direto para o Pro
  const D = await preview('Vaipro');
  await start(D);
  const pro = await http('GET', `/app/${D.slug}/relatorios`, { jar: D.jar });
  check('tela do Pro no teste: fala dos dias somados, não do Mensal', pro.status === 200 && pro.text.includes('Os dias que faltam do seu teste são somados') && !pro.text.includes('Já paga o Mensal'), String(pro.status));
  const p3 = await pay(D, PRODUCT.pro);
  const d = await read(D);
  check('Pro direto do teste: ativa como primeira compra', p3.json?.ok && d.plan_status === 'active' && days(d.pro_until) > 34.5 && days(d.pro_until) < 38.5 && d.paid_until === d.pro_until && /e-mail/.test(p3.json?.message || ''), p3.json?.message);
  if (tg) check('Telegram: venda do Pro diz que veio do teste', lastTg().includes('veio do teste, dia 1'), lastTg());
  if (!tg) note('Telegram', 'sem Telegram falso nesta rodada: textos conferidos só no teste unitário');
}
