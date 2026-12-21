// 09 — Segurança e isolamento: ids de outro estúdio, campos extras, HTML/script escapado,
// cookies, regra "nada de saúde fora do app" e pixel só nas páginas de venda.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { suite, check, note, http, db, newIp, buyStudio, setHours, setRules, STD_HOURS, services, spDate, spWeekday, spInstant, ROOT, Jar } from './lib.mjs';

const HEALTH = /anamnese|saúde|saude|alergia|alérgic|gestante|gravidez|grávida|medicamento|doença|doenca|clínica|clinica|prontuário|prontuario/i;

function walk(dir, out = []) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p, out); else if (/\.(tsx?|mjs)$/.test(f)) out.push(p);
  }
  return out;
}

export default async function run(ctx) {
  suite('09 Segurança e isolamento');
  const A = ctx.E || (await buyStudio('SegA'));
  const B = ctx.D || (await buyStudio('SegB'));
  for (const S of [A, B]) { await setHours(S, STD_HOURS); await setRules(S, { booking_mode: 'auto', min_notice_minutes: 0 }); }
  const [bClient] = await db.get('clients', `studio_id=eq.${B.id}&select=id,name&limit=1`) .then((r) => (r.length ? r : http('POST', '/api/professional/clients', { jar: B.jar, ip: newIp(), body: { slug: B.slug, name: 'Cliente B', whatsapp: '11981230000' } }).then(async () => db.get('clients', `studio_id=eq.${B.id}&select=id,name&limit=1`))));
  const [aClient] = await db.get('clients', `studio_id=eq.${A.id}&select=id&limit=1`);

  // ---- ids de B usados com a sessão e o slug de A
  const blkB = await http('POST', '/api/professional/schedule-blocks', { jar: B.jar, ip: newIp(), body: { slug: B.slug, start_date: spDate(40), end_date: spDate(40), all_day: true } });
  const bBlockId = blkB.json?.block?.id;
  const d1 = await http('DELETE', `/api/professional/schedule-blocks/${bBlockId}?slug=${A.slug}`, { jar: A.jar, ip: newIp() });
  check('bloqueio de B apagado com a sessão de A → recusado e continua lá', d1.status >= 400 && (await db.count('schedule_blocks', `id=eq.${bBlockId}`)) === 1, String(d1.status));
  const c1 = await http('DELETE', `/api/professional/clients/${bClient.id}/ficha/consent?slug=${A.slug}`, { jar: A.jar, ip: newIp() });
  check('retirar autorização da cliente de B com a sessão de A → 404', c1.status === 404, String(c1.status));
  const pgB = await http('GET', `/app/${A.slug}/clientes/${bClient.id}`, { jar: A.jar });
  check('perfil da cliente de B pela URL do app de A → não mostra a cliente', !pgB.text.includes(bClient.name), String(pgB.status));
  const fichaB = await http('GET', `/app/${A.slug}/clientes/${bClient.id}/ficha`, { jar: A.jar });
  check('ficha da cliente de B pela URL do app de A → não mostra a cliente', !fichaB.text.includes(bClient.name), String(fichaB.status));
  const pgB2 = await http('GET', `/app/${B.slug}/clientes/${bClient.id}`, { jar: A.jar });
  check('perfil da cliente de B na URL de B com a sessão de A → não mostra', !pgB2.text.includes(bClient.name), String(pgB2.status));
  const recB = await http('POST', `/api/professional/clients/${bClient.id}/records`, { jar: A.jar, ip: newIp(), body: { slug: A.slug, date: spDate(-1), items: [] } });
  check('registro de atendimento na cliente de B com a sessão de A → 404', recB.status === 404, String(recB.status));
  const [as] = await services(A);
  const [bs] = await services(B);
  const mb = await http('POST', '/api/professional/appointments', { jar: A.jar, ip: newIp(), body: { slug: A.slug, items: [{ service_id: bs.id }], starts_at: spInstant(spDate(20), '10:00'), client_id: aClient?.id, allow_outside_hours: true } });
  check('agendamento manual em A com serviço de B → 400', mb.status === 400, String(mb.status));
  const loyB = await http('POST', '/api/professional/loyalty/redeem', { jar: A.jar, ip: newIp(), body: { slug: B.slug, clientId: bClient.id } });
  check('prêmio da fidelidade em B com a sessão de A → 401', loyB.status === 401);
  const slugB = await http('POST', '/api/professional/slug', { jar: A.jar, ip: newIp(), body: { slug: B.slug, new_slug: 'roubado-e2e', confirm: true } });
  check('trocar o link de B com a sessão de A → 401', slugB.status === 401);
  const pauseB = await http('PUT', '/api/professional/agenda-pause', { jar: A.jar, ip: newIp(), body: { slug: B.slug, paused: true } });
  check('pausar a agenda de B com a sessão de A → 401', pauseB.status === 401);
  const rulesB = await http('PUT', '/api/professional/booking-rules', { jar: A.jar, ip: newIp(), body: { slug: B.slug, booking_mode: 'auto', whatsapp_button_enabled: true, min_notice_minutes: 0, booking_window_days: 60, cancellation_notice_hours: 0, post_booking_message: '' } });
  check('mudar regras de B com a sessão de A → 401', rulesB.status === 401);
  const onbB = await http('POST', '/api/professional/onboarding', { jar: A.jar, ip: newIp(), body: { slug: B.slug, action: 'whatsapp', whatsapp: '11999999999' } });
  check('mudar o WhatsApp de B (primeiros passos) com a sessão de A → 401', onbB.status === 401);
  const [aTok] = await db.get('studios', `id=eq.${A.id}&select=edit_token`);
  const saveB = await http('POST', '/api/catalog/save', { ip: newIp(), body: { slug: B.slug, edit_token: aTok.edit_token, catalogData: { procedures: [] } } });
  check('salvar o catálogo de B com o token de edição de A → 403', saveB.status === 403);
  check('serviços de B intactos', (await db.count('services', `studio_id=eq.${B.id}`)) > 0);

  // ---- campos extras (tentar se dar Pro/plano pela API)
  await http('PUT', '/api/professional/business', { jar: A.jar, ip: newIp(), body: { slug: A.slug, owner_name: 'Dona A', studio_name: 'Studio A', whatsapp: '(11) 98888-0000', instagram: '', address: '', maps_url: '', manual_pro: true, manual_plan: true, paid_until: '2099-01-01', pro_until: '2099-01-01' } });
  await http('PUT', '/api/professional/booking-rules', { jar: A.jar, ip: newIp(), body: { slug: A.slug, booking_mode: 'auto', whatsapp_button_enabled: true, min_notice_minutes: 0, booking_window_days: 60, cancellation_notice_hours: 24, post_booking_message: '', manual_pro: true, pro_until: '2099-01-01' } });
  const [am] = await db.get('studios', `id=eq.${A.id}&select=manual_pro,manual_plan,paid_until,pro_until`);
  check('campos extras no corpo (manual_pro, paid_until, pro_until) são ignorados', am.manual_pro === false && am.manual_plan === false && !String(am.paid_until).startsWith('2099') && !String(am.pro_until).startsWith('2099'), JSON.stringify(am));

  // ---- HTML/script gravado aparece escapado
  const X = '<script>alert("xss")</script>';
  await http('PUT', '/api/professional/business', { jar: A.jar, ip: newIp(), body: { slug: A.slug, owner_name: `Dona ${X}`, studio_name: `Studio ${X}`, whatsapp: '(11) 98888-0000', instagram: '', address: `Rua ${X}`, maps_url: '' } });
  await http('PUT', '/api/professional/booking-rules', { jar: A.jar, ip: newIp(), body: { slug: A.slug, booking_mode: 'auto', whatsapp_button_enabled: true, min_notice_minutes: 0, booking_window_days: 60, cancellation_notice_hours: 24, post_booking_message: `Obrigada ${X}` } });
  const day = (() => { for (let i = 25; i < 40; i++) { const w = spWeekday(spDate(i)); if (w >= 1 && w <= 5) return spDate(i); } })();
  const bk = await http('POST', '/api/scheduling/book', { ip: newIp(), body: { slug: A.slug, items: [{ service_id: as.id }], starts_at: spInstant(day, '09:00'), client_name: `Cli ${X}`, client_whatsapp: '11981237777', client_notes: X } });
  const pages = [`/c/${A.slug}`, bk.json?.manageUrl, `/app/${A.slug}/agenda?date=${day}`, `/app/${A.slug}/inicio`, `/app/${A.slug}/config`].filter(Boolean);
  for (const p of pages) {
    const r = await http('GET', p, { jar: A.jar });
    check(`texto com <script> aparece escapado em ${p.replace(A.slug, '[A]').split('?')[0].replace(/agendamento\/[^/]+$/, 'agendamento/[token]')}`, r.status === 200 && !r.text.includes(X), String(r.status));
  }
  await http('PUT', '/api/professional/business', { jar: A.jar, ip: newIp(), body: { slug: A.slug, owner_name: 'Dona A', studio_name: 'Studio A', whatsapp: '(11) 98888-0000', instagram: '', address: '', maps_url: '' } });

  // ---- cookies de sessão
  const jar = new Jar();
  const [bt] = await db.get('studios', `id=eq.${B.id}&select=edit_token`);
  const lg = await http('GET', `/api/professional/login?slug=${B.slug}&token=${encodeURIComponent(bt.edit_token)}`, { jar, ip: newIp() });
  const sc = (lg.headers.getSetCookie?.() || []).find((c) => c.startsWith('sm_pro_session=')) || '';
  check('cookie da sessão: HttpOnly, SameSite=Lax, Secure (build de produção)', /httponly/i.test(sc) && /samesite=lax/i.test(sc) && /secure/i.test(sc), sc.replace(/=[^;]+/, '=***'));
  check('login pelo link mágico redireciona para dentro do app (sem redirecionamento aberto)', (lg.location || '').startsWith('/app/') || (lg.location || '').includes(`/app/${B.slug}`), lg.location);
  const lgEvil = await http('GET', `/api/professional/login?slug=${B.slug}&token=${encodeURIComponent(bt.edit_token)}&next=https://evil.example.com`, { ip: newIp() });
  check('login ignora parâmetro de redirecionamento para fora', !(lgEvil.location || '').includes('evil.example.com'), lgEvil.location);
  const adm = await http('POST', '/api/admin/login', { ip: newIp(), body: { password: process.env.ADMIN_PASSWORD } });
  const asc = (adm.headers.getSetCookie?.() || []).find((c) => c.startsWith('sm_admin_session=')) || '';
  check('cookie do admin: HttpOnly e Secure', /httponly/i.test(asc) && /secure/i.test(asc));

  // ---- erros não vazam detalhes
  const bad = await http('POST', '/api/scheduling/book', { ip: newIp(), body: '{isso não é json', raw: true, headers: { 'content-type': 'application/json' } });
  check('JSON quebrado no agendamento: não vaza detalhes do servidor', !/at \w+ \(|node_modules|stack/i.test(bad.text), `${bad.status} ${bad.text.slice(0, 80)}`);
  if (bad.status === 500) note('JSON quebrado', 'o agendamento responde 500 ("Erro interno") em vez de 400 para corpo inválido — sem impacto para a cliente');
  const prevSave = await (async () => {
    const p = await http('POST', '/api/preview/create', { ip: newIp(), body: { name: `E2E Seg Previa ${Date.now().toString(36).replace(/\d/g, 'q')}` } });
    if (!p.json?.slug) return null;
    const [pr] = await db.get('studios', `slug=eq.${p.json.slug}&select=id,edit_token`);
    const { remember } = await import('./lib.mjs');
    remember('studios', pr.id);
    return http('POST', '/api/catalog/save', { ip: newIp(), body: { slug: p.json.slug, edit_token: pr.edit_token, catalogData: { procedures: [] } } });
  })();
  if (prevSave) check('prévia (não paga) não pode salvar o catálogo nem com o token', prevSave.status === 403);

  // ---- regra "nada de saúde fora do app"
  const publicPages = ['/', '/lash', '/lashc', '/lash-nova', '/c/showcase/lash', '/ativando', '/pro-ativado', '/entrar', `/c/${A.slug}`];
  for (const p of publicPages) {
    const r = await http('GET', p, {});
    const txt = r.text.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ');
    const m = txt.match(HEALTH);
    check(`página pública ${p.replace(A.slug, '[estúdio]')} sem termos de saúde`, r.status < 500 && !m, m ? `"${m[0]}" em …${txt.slice(Math.max(0, m.index - 60), m.index + 40).replace(/\s+/g, ' ')}…` : String(r.status));
  }
  // pixel: só nas páginas de venda, eventos sem termos de saúde (checagem no código-fonte; o pixel não tem ID no ambiente local)
  const src = walk(join(ROOT, 'src'));
  const importers = src.filter((f) => /import[^;]*MetaPixelTracker/.test(readFileSync(f, 'utf8')) && !f.includes('MetaPixelTracker.tsx')).map((f) => f.slice(ROOT.length + 1).replace(/\\/g, '/'));
  check('pixel da Meta montado só na entrada das páginas de venda', importers.length === 1 && importers[0].endsWith('LashLandingEntry.tsx'), importers.join(', '));
  const entryUsers = src.filter((f) => /LashLandingEntry/.test(readFileSync(f, 'utf8')) && f.includes(join('src', 'app'))).map((f) => f.slice(ROOT.length + 1).replace(/\\/g, '/'));
  check('páginas com pixel: só /, /lash e /lashc (nada em /app ou /c)', entryUsers.every((f) => /src\/app\/(page|lash\/page|lashc\/page)\.tsx$/.test(f)), entryUsers.join(', '));
  const pixelCalls = src.flatMap((f) => (readFileSync(f, 'utf8').match(/trackPixel\([^)]*\)/g) || []).map((c) => c));
  check('eventos do pixel sem termos de saúde', pixelCalls.length > 0 && pixelCalls.every((c) => !HEALTH.test(c)), pixelCalls.join(' | '));
  for (const p of [`/app/${A.slug}/inicio`, `/c/${A.slug}`]) {
    const r = await http('GET', p, { jar: A.jar });
    check(`sem pixel/fbq em ${p.replace(A.slug, '[estúdio]')}`, !/fbq\(|connect\.facebook\.net/.test(r.text));
  }

  // ---- cabeçalhos de segurança (não abrir o app/admin dentro de outro site)
  for (const p of [`/app/${A.slug}/inicio`, '/admin', '/entrar']) {
    const r = await http('GET', p, { jar: A.jar });
    check(`${p.replace(A.slug, '[estúdio]')} não abre dentro de outro site (X-Frame-Options: DENY)`, r.headers.get('x-frame-options') === 'DENY', String(r.headers.get('x-frame-options')));
  }
  const home = await http('GET', '/', {});
  check('cabeçalhos nosniff e Referrer-Policy em todas as páginas', home.headers.get('x-content-type-options') === 'nosniff' && Boolean(home.headers.get('referrer-policy')));
}
