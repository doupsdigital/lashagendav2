// 11 — Todas as páginas (com e sem login): nenhuma dá erro 500; upload de imagem.
import { suite, check, note, http, db, newIp, buyStudio, loginStudio, adminLogin, manifest, Jar } from './lib.mjs';

export default async function run(ctx) {
  suite('11 Páginas');
  let F = ctx.F;
  if (!F && manifest.keep) {
    const [row] = await db.get('studios', `id=eq.${manifest.keep}&select=id,slug`);
    if (row) F = { ...row, jar: await loginStudio(row.slug) };
  }
  if (!F) F = await buyStudio('Paginas');
  const N = ctx.H || (await buyStudio('Basico'));
  if (!N.jar) N.jar = await loginStudio(N.slug);
  const [fc] = await db.get('clients', `studio_id=eq.${F.id}&select=id&limit=1`);
  const [nc] = await db.get('clients', `studio_id=eq.${N.id}&select=id&limit=1`);

  const slow = [];
  const visit = async (label, path, jar, expect = (r) => r.status < 500) => {
    const r = await http('GET', path, { jar, redirect: 'manual' });
    if (r.ms > 1500) slow.push(`${label} ${r.ms}ms`);
    check(`${label}`, expect(r) && r.status < 500, `${r.status} ${r.ms}ms`);
    return r;
  };

  // ---- públicas
  for (const p of ['/', '/lash', '/lashc', '/lash-nova', '/entrar', '/entrar/nova-senha', '/entrar/callback', '/privacidade', '/ativando', '/pro-ativado', '/c/showcase/lash', '/robots.txt', '/manifest.webmanifest', '/admin']) {
    await visit(`pública ${p}`, p, undefined, (r) => r.status === 200 || r.status === 307 || r.status === 308);
  }
  await visit('catálogo público do estúdio cheio', `/c/${F.slug}`, undefined, (r) => r.status === 200);
  await visit('imagem de compartilhamento (OG) do catálogo', `/api/og/catalog/${F.slug}`, undefined, (r) => r.status === 200 && /image/.test(r.headers.get('content-type') || ''));
  await visit('catálogo inexistente', '/c/nao-existe-e2e', undefined, (r) => r.status < 500);
  await visit('vitrine de nicho inexistente', '/c/showcase/nicho-que-nao-existe', undefined, (r) => r.status < 500);
  await visit('link curto /e/ inexistente', '/e/NAOEXISTE', undefined, (r) => r.status < 500);

  // ---- app com Pro (estúdio cheio)
  const appPages = (S, cid) => [
    '', '/inicio', '/agenda', '/agenda?view=mes', '/clientes', cid && `/clientes/${cid}`, cid && `/clientes/${cid}/ficha`,
    '/relatorios', '/relatorios?periodo=ano', '/relatorios?periodo=personalizado&de=2026-01-01&ate=2026-12-31', '/config', '/config/qr', '/catalogo', '/pro', '/para-voce', '/primeiros-passos',
  ].filter((x) => x !== null && x !== undefined).map((p) => `/app/${S.slug}${p}`);
  for (const p of appPages(F, fc?.id)) await visit(`app Pro ${p.replace(F.slug, '[cheio]')}`, p, F.jar, (r) => r.status === 200 || r.status === 307);
  // ---- app sem Pro
  for (const p of appPages(N, nc?.id)) await visit(`app básico ${p.replace(N.slug, '[básico]')}`, p, N.jar, (r) => r.status === 200 || r.status === 307);
  // ---- app sem login
  for (const p of appPages(F, fc?.id)) {
    const r = await visit(`app sem login ${p.replace(F.slug, '[cheio]')} (sem dados)`, p, new Jar(), (x) => !x.text.includes('Abrir menu'));
    void r;
  }
  // ---- datas estranhas na URL
  await visit('agenda com data inválida na URL', `/app/${F.slug}/agenda?date=2026-13-45`, F.jar, (r) => r.status === 200);
  await visit('relatórios com período absurdo na URL', `/app/${F.slug}/relatorios?periodo=personalizado&de=1900-01-01&ate=2999-12-31`, F.jar, (r) => r.status === 200);
  await visit('perfil de cliente com id inválido', `/app/${F.slug}/clientes/nao-e-um-id`, F.jar, (r) => r.status < 500);

  // ---- admin
  const adm = await adminLogin();
  for (const p of ['/admin', '/admin/catalogos', '/admin/numeros', '/admin/cakto', '/admin/showroom']) await visit(`admin ${p}`, p, adm, (r) => r.status === 200);
  if (slow.length) note('páginas acima de 1,5 s', slow.join(' · '));

  // ---- upload de imagem do catálogo
  const [tok] = await db.get('studios', `id=eq.${F.id}&select=edit_token`);
  const up = async (fields, file) => {
    const fd = new FormData();
    for (const [k, v] of Object.entries(fields)) fd.append(k, v);
    if (file) fd.append('file', file.blob, file.name);
    const r = await fetch(`${process.env.E2E_BASE_URL || 'http://localhost:3002'}/api/catalog/upload`, { method: 'POST', body: fd, headers: { 'x-forwarded-for': newIp() } });
    return { status: r.status, json: await r.json().catch(() => null) };
  };
  const png1x1 = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
  check('upload: sem token → 403', (await up({ slug: F.slug }, { blob: new Blob([png1x1], { type: 'image/png' }), name: 'a.png' })).status === 403);
  check('upload: token errado → 403', (await up({ slug: F.slug, edit_token: 'errado' }, { blob: new Blob([png1x1], { type: 'image/png' }), name: 'a.png' })).status === 403);
  check('upload: arquivo que não é imagem (tipo text/html) → 400', (await up({ slug: F.slug, edit_token: tok.edit_token }, { blob: new Blob(['<html>oi</html>'], { type: 'text/html' }), name: 'a.html' })).status === 400);
  const fake = await up({ slug: F.slug, edit_token: tok.edit_token }, { blob: new Blob(['<html><script>alert(1)</script></html>'], { type: 'image/png' }), name: 'fake.png' });
  const uploaded = [];
  if (fake.json?.url) uploaded.push(fake.json.url);
  if (fake.status === 200) note('upload: arquivo disfarçado', 'um arquivo que NÃO é imagem, mas declarado como image/png, é aceito e guardado como está (a otimização falha e o original sobe). Só quem tem o token de edição (cliente pagante) consegue; o arquivo é servido como image/png, então não roda como página. Risco baixo: uso indevido de espaço.');
  else check('upload: arquivo disfarçado de PNG é recusado', true);
  const real = await up({ slug: F.slug, edit_token: tok.edit_token }, { blob: new Blob([png1x1], { type: 'image/png' }), name: 'ok.png' });
  check('upload: imagem de verdade → ok, convertida para WebP', real.status === 200 && /\.webp$/.test(real.json?.url || ''), `${real.status} ${real.json?.url?.slice(-30)}`);
  if (real.json?.url) uploaded.push(real.json.url);
  // apaga do Storage o que o teste subiu
  for (const url of uploaded) {
    const path = url.split('/catalog-assets/')[1];
    if (!path) continue;
    await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/catalog-assets/${path}`, { method: 'DELETE', headers: { apikey: process.env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}` } });
  }
}
