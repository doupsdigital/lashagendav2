// 02 — Acesso e login: link mágico, link curto, cookie, senha (Supabase Auth), admin.
import { suite, check, note, http, db, Jar, newIp, buyStudio, remember, signedSession, auth } from './lib.mjs';

export default async function run(ctx) {
  suite('02 Acesso e login');
  const A = ctx.bought || (await buyStudio('Acesso'));
  const B = await buyStudio('Outra');
  ctx.A = A;
  ctx.B = B;

  // ---- link mágico
  const [rowA] = await db.get('studios', `id=eq.${A.id}&select=edit_token,app_short_code`);
  const wrong = await http('GET', `/api/professional/login?slug=${A.slug}&token=errado`, { ip: newIp() });
  check('link mágico: token errado → 401', wrong.status === 401);
  const swapped = await http('GET', `/api/professional/login?slug=${B.slug}&token=${encodeURIComponent(rowA.edit_token)}`, { ip: newIp() });
  check('link mágico: token de um estúdio não entra no outro', swapped.status === 401);
  const prev = await http('POST', '/api/preview/create', { ip: newIp(), body: { name: `E2E Prevlogin ${Date.now().toString(36).replace(/\d/g, 'x')}` } });
  if (prev.json?.slug) {
    const [pr] = await db.get('studios', `slug=eq.${prev.json.slug}&select=id,edit_token`);
    remember('studios', pr.id);
    const pl = await http('GET', `/api/professional/login?slug=${prev.json.slug}&token=${encodeURIComponent(pr.edit_token)}`, { ip: newIp() });
    check('link mágico: prévia (não paga) não entra no app', pl.status === 401, String(pl.status));
  }

  // ---- link curto /a/CODIGO
  const jarShort = new Jar();
  const s1 = await http('GET', `/a/${rowA.app_short_code}`, { ip: newIp(), jar: jarShort });
  check('link curto: redireciona para o login do estúdio certo', (s1.status === 307 || s1.status === 302) && (s1.location || '').includes(`slug=${A.slug}`));
  const s2 = await http('GET', '/a/NAOEXISTE', { ip: newIp() });
  check('link curto: código inexistente volta para a página inicial', (s2.status === 307 || s2.status === 302) && !(s2.location || '').includes('token='));

  // ---- cookie da sessão
  const appA = await http('GET', `/app/${A.slug}/agenda`, { jar: A.jar });
  check('sessão: o cookie de A abre o app de A', appA.status === 200 && appA.text.includes('Abrir menu'));
  const cross = await http('GET', `/app/${B.slug}/agenda`, { jar: A.jar });
  check('sessão: o cookie de A NÃO mostra o app de B', !cross.text.includes('Abrir menu'), String(cross.status));
  const apiCross = await http('GET', `/api/professional/clients?slug=${B.slug}&q=a`, { jar: A.jar, ip: newIp() });
  check('sessão: o cookie de A não lê clientes de B pela API (401)', apiCross.status === 401, String(apiCross.status));
  const forged = new Jar();
  forged.set('sm_pro_session', `${B.slug}.${Date.now() + 3600e3}.${'0'.repeat(64)}`);
  const f1 = await http('GET', `/api/professional/clients?slug=${B.slug}&q=a`, { jar: forged, ip: newIp() });
  check('sessão: cookie com assinatura falsa é recusado', f1.status === 401);
  const expired = new Jar();
  expired.set('sm_pro_session', signedSession(B.slug, Date.now() - 1000));
  const f2 = await http('GET', `/api/professional/clients?slug=${B.slug}&q=a`, { jar: expired, ip: newIp() });
  check('sessão: cookie vencido é recusado', f2.status === 401);
  const tampered = new Jar();
  const good = signedSession(B.slug);
  tampered.set('sm_pro_session', good.replace(/^[^.]+/, A.slug));
  const f3 = await http('GET', `/api/professional/clients?slug=${A.slug}&q=a`, { jar: tampered, ip: newIp() });
  check('sessão: trocar o slug dentro do cookie invalida a assinatura', f3.status === 401);
  const none = await http('GET', `/app/${A.slug}/agenda`, {});
  check('sessão: sem cookie o app não mostra dados', !none.text.includes('Abrir menu'), String(none.status));

  // ---- criar acesso com e-mail e senha (Supabase Auth)
  const email = `e2e-${A.slug}@example.com`;
  const short = await http('POST', '/api/professional/create-access', { jar: A.jar, ip: newIp(), body: { slug: A.slug, email, password: '1234567' } });
  check('criar acesso: senha com menos de 8 caracteres é recusada', short.status === 400 && short.json?.field === 'password');
  const badMail = await http('POST', '/api/professional/create-access', { jar: A.jar, ip: newIp(), body: { slug: A.slug, email: 'nao-e-email', password: 'SenhaBoa2026' } });
  check('criar acesso: e-mail inválido é recusado', badMail.status === 400 && badMail.json?.field === 'email');
  const noSess = await http('POST', '/api/professional/create-access', { ip: newIp(), body: { slug: A.slug, email, password: 'SenhaBoa2026' } });
  check('criar acesso: sem sessão → 401', noSess.status === 401);
  const ca = await http('POST', '/api/professional/create-access', { jar: A.jar, ip: newIp(), body: { slug: A.slug, email, password: 'SenhaBoa2026' } });
  check('criar acesso: e-mail + senha criam o acesso', ca.status === 200 && ca.json?.success, `${ca.status} ${ca.json?.message || ''}`);
  const [linked] = await db.get('studios', `id=eq.${A.id}&select=auth_user_id`);
  if (linked.auth_user_id) remember('authUsers', linked.auth_user_id);
  const again = await http('POST', '/api/professional/create-access', { jar: A.jar, ip: newIp(), body: { slug: A.slug, email: `outro-${email}`, password: 'SenhaBoa2026' } });
  check('criar acesso: segundo acesso no mesmo estúdio é recusado (409)', again.status === 409);
  const steal = await http('POST', '/api/professional/create-access', { jar: B.jar, ip: newIp(), body: { slug: B.slug, email, password: 'OutraSenha2026' } });
  check('criar acesso: o e-mail de A com outra senha não entra em B', steal.status === 409 && steal.json?.field === 'password', `${steal.status} ${steal.json?.message}`);
  const steal2 = await http('POST', '/api/professional/create-access', { jar: B.jar, ip: newIp(), body: { slug: B.slug, email, password: 'SenhaBoa2026' } });
  check('criar acesso: o mesmo login não pode ser de dois estúdios', steal2.status === 409, `${steal2.status} ${steal2.json?.message}`);

  // entrar com e-mail e senha → sessão do app
  const si = await auth.signIn(email, 'SenhaBoa2026');
  check('entrar: e-mail + senha funcionam no Supabase', si.status === 200 && Boolean(si.json?.access_token));
  const jarAuth = new Jar();
  const sfa = await http('POST', '/api/professional/session-from-auth', { jar: jarAuth, ip: newIp(), body: { access_token: si.json?.access_token } });
  check('entrar: o login vira a sessão do app do estúdio certo', sfa.status === 200 && sfa.json?.slug === A.slug && Boolean(jarAuth.c.sm_pro_session));
  const sfaBad = await http('POST', '/api/professional/session-from-auth', { ip: newIp(), body: { access_token: 'invalido' } });
  check('entrar: token inválido → 401', sfaBad.status === 401);
  const wrongPw = await auth.signIn(email, 'SenhaErrada99');
  check('entrar: senha errada é recusada', wrongPw.status === 400);

  // esqueci a senha (sem e-mail de verdade aqui)
  const rs = await http('POST', '/api/auth/password-reset', { ip: newIp(), body: { email } });
  check('esqueci a senha: responde igual exista ou não o e-mail', rs.status === 200);
  const rs2 = await http('POST', '/api/auth/password-reset', { ip: newIp(), body: { email: 'ninguem-e2e@example.com' } });
  check('esqueci a senha: e-mail desconhecido tem a mesma resposta (não revela contas)', rs2.status === 200 && JSON.stringify(rs2.json) === JSON.stringify(rs.json), `${JSON.stringify(rs.json)} vs ${JSON.stringify(rs2.json)}`);
  const ipR = newIp();
  const resets = [];
  for (let i = 0; i < 6; i++) resets.push((await http('POST', '/api/auth/password-reset', { ip: ipR, body: { email: `x${i}-e2e@example.com` } })).status);
  check('esqueci a senha: limite por IP (6º pedido em 15 min bloqueado)', resets[5] === 429, resets.join(','));

  // sair
  const jarOut = new Jar();
  jarOut.set('sm_pro_session', signedSession(A.slug));
  const lo = await http('POST', '/api/professional/logout', { jar: jarOut, ip: newIp() });
  check('sair: apaga o cookie da sessão', lo.status < 400 && !jarOut.c.sm_pro_session, `${lo.status} cookie=${Boolean(jarOut.c.sm_pro_session)}`);

  // ---- limite do login por link
  const ipL = newIp();
  const logins = [];
  for (let i = 0; i < 11; i++) logins.push((await http('GET', `/api/professional/login?slug=${A.slug}&token=x${i}`, { ip: ipL })).status);
  check('link mágico: limite de tentativas por IP (11ª bloqueada)', logins[10] === 429, logins.join(','));

  // ---- admin
  const ipAd = newIp();
  const ad1 = await http('POST', '/api/admin/login', { ip: ipAd, body: { password: 'errada' } });
  check('admin: senha errada → 401', ad1.status === 401);
  for (const p of ['/api/admin/catalogs-list']) {
    const r = await http('GET', p, { ip: newIp() });
    check(`admin: ${p} sem login → bloqueado`, r.status === 401 || r.status === 403, String(r.status));
  }
  const pageNo = await http('GET', '/admin/catalogos', {});
  check('admin: página de catálogos sem login não mostra a lista', !pageNo.text.includes(A.slug), String(pageNo.status));
  const actNo = await http('PATCH', '/api/admin/catalog-actions', { ip: newIp(), body: { id: A.id, manual_pro: true } });
  check('admin: ação sem login → bloqueada', actNo.status === 401 || actNo.status === 403, String(actNo.status));
  const [aStill] = await db.get('studios', `id=eq.${A.id}&select=manual_pro`);
  check('admin: a ação bloqueada não mudou nada', aStill.manual_pro === false);
  note('admin: tentativas de senha', 'limite de 10 por 15 min por IP (configurado no código)');
}
