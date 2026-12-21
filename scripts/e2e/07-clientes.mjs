// 07 — Clientes: cadastro, busca, perfil, editar, duplicado, excluir (com/sem histórico).
import { suite, check, http, db, newIp, buyStudio, loginStudio } from './lib.mjs';

export default async function run(ctx) {
  suite('07 Clientes');
  const S = ctx.E || (await buyStudio('Clientes'));
  if (!S.jar) S.jar = await loginStudio(S.slug);
  const post = (body) => http('POST', '/api/professional/clients', { jar: S.jar, ip: newIp(), body: { slug: S.slug, ...body } });
  const patch = (id, body, jar = S.jar) => http('PATCH', `/api/professional/clients/${id}`, { jar, ip: newIp(), body: { slug: S.slug, ...body } });
  const del = (id, jar = S.jar, slug = S.slug) => http('DELETE', `/api/professional/clients/${id}?slug=${slug}`, { jar, ip: newIp() });

  // ---- cadastro
  check('cadastro: sem nome → 400', (await post({ name: ' ' })).status === 400);
  check('cadastro: WhatsApp inválido → 400', (await post({ name: 'Teste', whatsapp: '9999' })).status === 400);
  const c1 = await post({ name: '  Luana   Prado  ', whatsapp: '(62) 98111-2233' });
  check('cadastro: nome limpo e WhatsApp normalizado', c1.status === 200 && c1.json?.client?.id);
  const [r1] = await db.get('clients', `id=eq.${c1.json.client.id}&select=name,whatsapp_digits,source`);
  check('cadastro: gravado (nome sem espaços extras, só dígitos, origem manual)', r1.name === 'Luana Prado' && r1.whatsapp_digits === '62981112233' && r1.source === 'manual', JSON.stringify(r1));
  const dup = await post({ name: 'Outra Luana', whatsapp: '+55 62 98111-2233' });
  check('cadastro: mesmo WhatsApp (escrito diferente) → 409 dizendo de quem é', dup.status === 409 && dup.json?.duplicate?.name === 'Luana Prado');
  const c2 = await post({ name: 'Sem Zap' });
  check('cadastro: sem WhatsApp é permitido', c2.status === 200);
  const c3 = await post({ name: '<img src=x onerror=alert(1)>', whatsapp: '62981112244' });
  check('cadastro: nome com HTML é guardado como texto', c3.status === 200);

  // ---- busca
  const q = (term) => http('GET', `/api/professional/clients?slug=${S.slug}&q=${encodeURIComponent(term)}`, { jar: S.jar, ip: newIp() });
  check('busca por nome (parte, sem acento/maiúscula)', (await q('luana')).json?.clients?.some((c) => c.id === c1.json.client.id));
  check('busca por WhatsApp (parte dos dígitos)', (await q('98111-22')).json?.clients?.some((c) => c.id === c1.json.client.id));
  const weird = await q('%_,()*');
  check('busca com caracteres especiais não quebra', weird.status === 200, String(weird.status));
  if (ctx.D?.jar) check('busca com sessão de outro estúdio → 401', (await http('GET', `/api/professional/clients?slug=${S.slug}&q=a`, { jar: ctx.D.jar, ip: newIp() })).status === 401);

  // ---- editar
  const e1 = await patch(c1.json.client.id, { name: 'Luana P. Prado', whatsapp: '(62) 98111-2233', email: 'LUANA@Example.com', birth_date: '1995-03-10', notes: 'Prefere de manhã' });
  const [r2] = await db.get('clients', `id=eq.${c1.json.client.id}&select=name,email,birth_date,notes`);
  check('editar: nome, e-mail (minúsculo), aniversário e observações', e1.status === 200 && r2.email === 'luana@example.com' && r2.birth_date === '1995-03-10' && r2.notes === 'Prefere de manhã', JSON.stringify(r2));
  check('editar: e-mail inválido → 400', (await patch(c1.json.client.id, { name: 'Luana', email: 'luana@' })).status === 400);
  check('editar: aniversário no futuro → 400', (await patch(c1.json.client.id, { name: 'Luana', birth_date: '2099-01-01' })).status === 400);
  check('editar: aniversário 30/02 → 400', (await patch(c1.json.client.id, { name: 'Luana', birth_date: '1990-02-30' })).status === 400);
  check('editar: observações gigantes → 400', (await patch(c1.json.client.id, { name: 'Luana', notes: 'x'.repeat(5000) })).status === 400);
  const e5 = await patch(c2.json.client.id, { name: 'Sem Zap', whatsapp: '62981112233' });
  check('editar: pôr o WhatsApp de outra cliente → 409', e5.status === 409 && e5.json?.reason === 'duplicate', String(e5.status));
  if (ctx.D?.jar) check('editar com sessão de outro estúdio → 401', (await patch(c1.json.client.id, { name: 'Hack' }, ctx.D.jar)).status === 401);
  if (ctx.D) {
    const [foreign] = await db.get('clients', `studio_id=eq.${ctx.D.id}&select=id,name&limit=1`);
    const ef = await patch(foreign.id, { name: 'Roubada' });
    const [still] = await db.get('clients', `id=eq.${foreign.id}&select=name`);
    check('editar: cliente de OUTRO estúdio (com a minha sessão) → 404 e nada muda', ef.status === 404 && still.name === foreign.name, `${ef.status} ${still.name}`);
    const df = await del(foreign.id);
    check('excluir: cliente de OUTRO estúdio → recusado e continua lá', df.status === 404 && (await db.count('clients', `id=eq.${foreign.id}`)) === 1, String(df.status));
  }

  // ---- perfil e excluir
  const prof = await http('GET', `/app/${S.slug}/clientes/${c1.json.client.id}`, { jar: S.jar });
  check('perfil da cliente abre', prof.status === 200 && prof.text.includes('Luana P. Prado'));
  const xss = await http('GET', `/app/${S.slug}/clientes/${c3.json.client.id}`, { jar: S.jar });
  check('perfil: nome com HTML aparece escapado', xss.status === 200 && !xss.text.includes('<img src=x onerror=alert(1)>'));
  const list = await http('GET', `/app/${S.slug}/clientes`, { jar: S.jar });
  check('lista de clientes abre', list.status === 200 && list.text.includes('Luana P. Prado'));
  check('excluir cliente sem histórico → ok', (await del(c2.json.client.id)).status === 200 && (await db.count('clients', `id=eq.${c2.json.client.id}`)) === 0);
  const [withHist] = await db.get('appointments', `studio_id=eq.${S.id}&select=client_id&limit=1`);
  const dh = await del(withHist.client_id);
  check('excluir cliente COM histórico → bloqueado (409, diz quantos atendimentos)', dh.status === 409 && dh.json?.reason === 'has_history' && dh.json?.appointments >= 1, `${dh.status} ${dh.json?.message}`);
  check('excluir id inválido → 404', (await del('nao-e-uuid')).status === 404 || (await del('nao-e-uuid')).status === 400);
}
