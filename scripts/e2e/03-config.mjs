// 03 — Configuração: Meu negócio, horários, bloqueios, regras, pausa, link, catálogo, primeiros passos.
import { suite, check, note, http, db, newIp, buyStudio, setHours, setRules, STD_HOURS, services, spDate, Jar } from './lib.mjs';

/** Monta o que o editor do catálogo manda (dados completos, como a tela). */
async function catalogDataFrom(S) {
  const [s] = await db.get('studios', `id=eq.${S.id}&select=*`);
  const svc = await db.get('services', `studio_id=eq.${S.id}&select=*&order=position`);
  return {
    client_name: s.owner_name, studio_name: s.studio_name, studio_label: s.studio_label, hero_phrase: s.hero_phrase,
    bio_description: s.bio, whatsapp_number: s.whatsapp, instagram_handle: s.instagram, address: s.address, maps_url: s.maps_url,
    avatar_url: s.avatar_url, cover_media_url: s.cover_media_url, instructions_bg_url: s.instructions_bg_url,
    final_screen_bg_url: s.final_screen_bg_url, cta_bg_url: s.cta_bg_url, layout_model: s.layout_model, theme_variant: s.theme_variant,
    instructions: { items: s.instructions_items || [] }, categories: s.categories || [],
    procedures: svc.map((p) => ({ id: p.id, title: p.title, description: p.description, category: p.category, price: p.price,
      price_from: p.price_from, duration_minutes: p.duration_minutes, image_url: p.image_url, extra_photos: p.extra_photos,
      badge: p.badge, is_highlight: p.is_highlight, specs: p.specs, bookable: p.bookable, active: p.active })),
  };
}

export default async function run(ctx) {
  suite('03 Configuração');
  const C = await buyStudio('Config');
  const B = ctx.B || (await buyStudio('Vizinha'));
  ctx.C = C;

  // ---- padrões do estúdio novo
  const [d] = await db.get('studios', `id=eq.${C.id}&select=booking_mode,min_notice_minutes,booking_window_days,cancellation_notice_hours,agenda_paused`);
  check('estúdio novo: padrões (aprovação, 2h, 60 dias, 24h, agenda aberta)',
    d.booking_mode === 'approval' && d.min_notice_minutes === 120 && d.booking_window_days === 60 && d.cancellation_notice_hours === 24 && !d.agenda_paused, JSON.stringify(d));
  const svc0 = await services(C);
  check('estúdio novo: já vem com serviços de exemplo', svc0.length >= 3, `${svc0.length} serviços`);
  const av0 = await http('GET', `/api/scheduling/availability?slug=${C.slug}&service_id=${svc0[0].id}&date=${spDate(3)}`, { ip: newIp() });
  check('estúdio novo sem horários: a agenda avisa "ainda não configurada" (não parece lotada)', av0.json?.noSchedulingYet === true, JSON.stringify(av0.json).slice(0, 120));

  // ---- Meu negócio
  const biz = (over) => http('PUT', '/api/professional/business', { jar: C.jar, ip: newIp(), body: { slug: C.slug, owner_name: 'Ana Teste', studio_name: 'Studio E2E', whatsapp: '(11) 98888-7777', instagram: '@studio.e2e', address: 'Rua das Flores, 10', maps_url: '', ...over } });
  const b1 = await biz({});
  check('Meu negócio: salva nome, estúdio, Instagram e endereço', b1.status === 200, `${b1.status} ${b1.json?.message || ''}`);
  const [bz] = await db.get('studios', `id=eq.${C.id}&select=owner_name,studio_name,instagram,address`);
  check('Meu negócio: gravado no banco', bz.owner_name === 'Ana Teste' && bz.studio_name === 'Studio E2E' && /studio\.e2e/.test(bz.instagram || ''), JSON.stringify(bz));
  const b2 = await biz({ owner_name: '   ' });
  check('Meu negócio: nome vazio é recusado', b2.status === 400 && b2.json?.field === 'owner_name');
  const b3 = await biz({ instagram: '<script>alert(1)</script>' });
  check('Meu negócio: Instagram inválido é recusado', b3.status === 400 && b3.json?.field === 'instagram', `${b3.status} ${b3.json?.field}`);
  const b4 = await biz({ maps_url: 'javascript:alert(1)' });
  check('Meu negócio: link de mapa perigoso é recusado', b4.status === 400 && b4.json?.field === 'maps_url', `${b4.status} ${b4.json?.field}`);
  const b5 = await http('PUT', '/api/professional/business', { ip: newIp(), body: { slug: C.slug, owner_name: 'Invasora' } });
  check('Meu negócio: sem sessão → 401', b5.status === 401);

  // ---- horários
  const h1 = await setHours(C, [{ weekday: 9, start_time: '09:00', end_time: '12:00' }]);
  check('horários: dia da semana inválido → 400', h1.status === 400);
  const h2 = await setHours(C, [{ weekday: 1, start_time: '09:00', end_time: '12:00' }, { weekday: 1, start_time: '11:00', end_time: '14:00' }]);
  check('horários: faixas sobrepostas no mesmo dia → 400', h2.status === 400 && /sobrep/i.test(h2.json?.message || ''));
  const h3 = await setHours(C, [{ weekday: 1, start_time: '12:00', end_time: '09:00' }]);
  check('horários: início depois do fim → 400', h3.status === 400);
  const h4 = await setHours(C, [{ weekday: 1, start_time: '9h', end_time: '12:00' }]);
  check('horários: hora em formato errado → 400', h4.status === 400);
  const h5 = await setHours(C, STD_HOURS);
  check('horários: grade com almoço (seg–sex 2 faixas, sáb 1) salva', h5.status === 200, `${h5.status} ${h5.json?.message || ''}`);
  check('horários: 11 faixas no banco', (await db.count('business_hours', `studio_id=eq.${C.id}`)) === 11);
  await setHours(C, STD_HOURS);
  check('horários: salvar de novo substitui (não duplica)', (await db.count('business_hours', `studio_id=eq.${C.id}`)) === 11);
  const h6 = await setHours(C, [...STD_HOURS, { weekday: 2, start_time: '10:00', end_time: '11:00' }]);
  check('horários: erro numa gravação não apaga a grade anterior', h6.status === 400 && (await db.count('business_hours', `studio_id=eq.${C.id}`)) === 11);
  const hB = await http('PUT', '/api/professional/business-hours', { jar: C.jar, ip: newIp(), body: { slug: B.slug, hours: [] } });
  check('horários: sessão de C não mexe nos horários de B', hB.status === 401);

  // ---- bloqueios
  const blk = (body) => http('POST', '/api/professional/schedule-blocks', { jar: C.jar, ip: newIp(), body: { slug: C.slug, ...body } });
  const k1 = await blk({ start_date: spDate(10), end_date: spDate(9), all_day: true });
  check('bloqueio: data final antes da inicial → 400', k1.status === 400);
  const k2 = await blk({ start_date: spDate(10), end_date: spDate(10), all_day: false, start_time: '14:00', end_time: '13:00' });
  check('bloqueio: hora inicial depois da final → 400', k2.status === 400);
  const k3 = await blk({ start_date: spDate(10), end_date: spDate(400), all_day: true });
  check('bloqueio: mais de 1 ano → 400', k3.status === 400);
  const k4 = await blk({ start_date: spDate(10), end_date: spDate(11), all_day: true, reason: 'Viagem' });
  check('bloqueio: dia inteiro salvo', k4.status === 200 && k4.json?.block?.id, `${k4.status} ${k4.json?.message || ''}`);
  const k5 = await blk({ start_date: spDate(12), end_date: spDate(12), all_day: false, start_time: '14:00', end_time: '16:00', reason: 'Médico' });
  check('bloqueio: faixa de horário salva', k5.status === 200 && k5.json?.block?.id);
  if (k4.json?.block?.id) {
    const del = await http('DELETE', `/api/professional/schedule-blocks/${k4.json.block.id}?slug=${C.slug}`, { jar: C.jar, ip: newIp() });
    check('bloqueio: excluir funciona', del.status === 200 && (await db.count('schedule_blocks', `id=eq.${k4.json.block.id}`)) === 0, String(del.status));
  }
  ctx.C.blockTimed = { date: spDate(12), from: '14:00', to: '16:00' };

  // ---- regras de agendamento
  const r1 = await setRules(C, { booking_mode: 'qualquer' });
  check('regras: modo inválido → 400', r1.status === 400 && r1.json?.field === 'booking_mode');
  const r2 = await setRules(C, { min_notice_minutes: -5 });
  check('regras: antecedência negativa → 400', r2.status === 400);
  const r3 = await setRules(C, { booking_window_days: 0 });
  check('regras: janela de 0 dias → 400', r3.status === 400);
  const r4 = await setRules(C, { post_booking_message: 'x'.repeat(501) });
  check('regras: mensagem pós-agendamento > 500 letras → 400', r4.status === 400 && r4.json?.field === 'post_booking_message');
  const r5 = await setRules(C, { booking_mode: 'auto', min_notice_minutes: 60, booking_window_days: 30, cancellation_notice_hours: 2, post_booking_message: 'Chegue 5 min antes.\n\n\n\nObrigada!' });
  const [rr] = await db.get('studios', `id=eq.${C.id}&select=booking_mode,min_notice_minutes,booking_window_days,cancellation_notice_hours,post_booking_message`);
  check('regras: salvas no banco (auto, 1h, 30 dias, 2h)', r5.status === 200 && rr.booking_mode === 'auto' && rr.min_notice_minutes === 60 && rr.booking_window_days === 30 && rr.cancellation_notice_hours === 2, JSON.stringify(rr));
  check('regras: mensagem limpa (no máximo 1 linha em branco)', rr.post_booking_message === 'Chegue 5 min antes.\n\nObrigada!', JSON.stringify(rr.post_booking_message));

  // ---- pausar agenda
  const p1 = await http('PUT', '/api/professional/agenda-pause', { jar: C.jar, ip: newIp(), body: { slug: C.slug, paused: true } });
  const [pp] = await db.get('studios', `id=eq.${C.id}&select=agenda_paused`);
  check('pausar agenda: grava', p1.status === 200 && pp.agenda_paused === true, `${p1.status} ${p1.json?.message || ''}`);
  const svc = await services(C);
  const day = (() => { for (let i = 2; i < 10; i++) { const w = new Date(`${spDate(i)}T12:00:00-03:00`).getUTCDay(); if (w >= 1 && w <= 5) return spDate(i); } })();
  const avP = await http('GET', `/api/scheduling/availability?slug=${C.slug}&service_id=${svc[0].id}&date=${day}`, { ip: newIp() });
  check('pausar agenda: a cliente não vê horários', avP.status === 400, `${avP.status}`);
  const bkP = await http('POST', '/api/scheduling/book', { ip: newIp(), body: { slug: C.slug, items: [{ service_id: svc[0].id }], starts_at: new Date(`${day}T10:00:00-03:00`).toISOString(), client_name: 'Cliente Pausa', client_whatsapp: '11988887777' } });
  check('pausar agenda: a cliente não consegue agendar (nem forçando pela API)', bkP.status >= 400 && bkP.status < 500, `${bkP.status}`);
  await http('PUT', '/api/professional/agenda-pause', { jar: C.jar, ip: newIp(), body: { slug: C.slug, paused: false } });
  const avU = await http('GET', `/api/scheduling/availability?slug=${C.slug}&service_id=${svc[0].id}&date=${day}`, { ip: newIp() });
  check('despausar: horários voltam', avU.status === 200 && avU.json?.slots?.length > 0, `${avU.status} ${avU.json?.slots?.length}`);

  // ---- trocar o link (slug)
  const sl = (new_slug, confirm = true, jar = C.jar, slug = C.slug) => http('POST', '/api/professional/slug', { jar, ip: newIp(), body: { slug, new_slug, confirm } });
  check('trocar link: sem confirmar → 400', (await sl('qualquer-coisa-e2e', false)).status === 400);
  check('trocar link: endereço reservado (admin) → 409', (await sl('admin')).status === 409);
  check('trocar link: endereço de outra profissional → 409', (await sl(B.slug)).status === 409);
  check('trocar link: endereço curto/inválido → 400', (await sl('a')).status === 400);
  const newSlug = `${C.slug}-novo`.slice(0, 40);
  const jarSl = new Jar(); Object.assign(jarSl.c, C.jar.c);
  const s5 = await sl(newSlug, true, jarSl);
  check('trocar link: endereço livre → troca e renova a sessão', s5.status === 200 && s5.json?.slug === newSlug && jarSl.c.sm_pro_session?.startsWith(newSlug + '.'), `${s5.status} ${s5.json?.message || ''}`);
  if (s5.status === 200) {
    const oldPage = await http('GET', `/c/${C.slug}`, {});
    check('trocar link: o endereço antigo deixa de abrir o catálogo (mostra "Catálogo Não Encontrado")', oldPage.text.includes('Catálogo Não Encontrado') && !oldPage.text.includes('Studio E2E'), String(oldPage.status));
    if (oldPage.status === 200) note('catálogo inexistente', 'a página "Catálogo Não Encontrado" responde HTTP 200 (não 404) e sem noindex — o Google pode indexar endereços velhos/errados');
    const newPage = await http('GET', `/c/${newSlug}`, {});
    check('trocar link: o endereço novo abre o catálogo', newPage.status === 200);
    note('trocar link', 'o link antigo para de funcionar (decisão da F10.3); quem tinha o link velho cai em "Catálogo Não Encontrado"');
    const back = await sl(C.slug, true, jarSl, newSlug);
    check('trocar link: voltar ao endereço antigo funciona', back.status === 200);
    Object.assign(C.jar.c, jarSl.c);
  }
  // corrida: duas profissionais pedindo o mesmo endereço ao mesmo tempo
  const race = `e2e-corrida-${Date.now().toString(36)}`;
  const [ra, rb] = await Promise.all([sl(race, true, C.jar, C.slug), sl(race, true, B.jar, B.slug)]);
  const winners = [ra, rb].filter((r) => r.status === 200).length;
  check('trocar link: duas pedindo o mesmo endereço ao mesmo tempo → só 1 fica com ele', winners === 1 && [ra.status, rb.status].includes(409), `${ra.status}/${rb.status}`);
  for (const [r, S] of [[ra, C], [rb, B]]) {
    if (r.status === 200) {
      const jj = new Jar(); Object.assign(jj.c, S.jar.c);
      const bb = await sl(S.slug, true, S.jar, race);
      if (bb.status !== 200) note('trocar link', `não voltou ao slug original: ${bb.status}`);
    }
  }

  // ---- editor do catálogo (salvar)
  const [tok] = await db.get('studios', `id=eq.${C.id}&select=edit_token`);
  const cd = await catalogDataFrom(C);
  const w1 = await http('POST', '/api/catalog/save', { ip: newIp(), body: { slug: C.slug, edit_token: 'errado', catalogData: cd } });
  check('catálogo: token de edição errado → 403', w1.status === 403);
  const keepId = cd.procedures[0].id;
  const removedId = cd.procedures[cd.procedures.length - 1].id;
  const svcB = await services(B);
  const foreignId = svcB[0].id;
  cd.procedures[0].title = 'Clássico Renomeado E2E';
  cd.procedures[0].price = 135.555;
  cd.procedures.pop();
  cd.procedures.push({ id: 'novo-123', title: 'Serviço Novo E2E', price: 80, duration_minutes: 60, category: 'Geral',
    variations: [{ id: 'var-1', name: 'Curto', price: 70, duration_minutes: 45 }, { id: 'var-2', name: 'Longo', price: 95, duration_minutes: 75 }] });
  cd.procedures.push({ id: foreignId, title: 'Tentativa de roubo', price: 1, duration_minutes: 30 });
  cd.procedures.push({ id: 'novo-oculto', title: 'Só no catálogo E2E', price: 50, duration_minutes: 30, bookable: false });
  const w2 = await http('POST', '/api/catalog/save', { ip: newIp(), body: { slug: C.slug, edit_token: tok.edit_token, catalogData: cd } });
  check('catálogo: salvar com o token certo', w2.status === 200 && w2.json?.success, `${w2.status} ${w2.json?.message || ''}`);
  const after = await db.get('services', `studio_id=eq.${C.id}&select=id,title,price,bookable&order=position`);
  const kept = after.find((s) => s.id === keepId);
  check('catálogo: serviço editado mantém o mesmo id (agendamentos não se perdem)', kept?.title === 'Clássico Renomeado E2E');
  check('catálogo: preço arredondado para centavos', Number(kept?.price) === 135.56, String(kept?.price));
  check('catálogo: serviço removido do editor sai do banco', !after.some((s) => s.id === removedId));
  check('catálogo: serviço novo ganha id real (idMap devolvido)', Boolean(w2.json?.idMap?.['novo-123']) && after.some((s) => s.id === w2.json.idMap['novo-123']));
  const newSvcId = w2.json?.idMap?.['novo-123'];
  const vars = newSvcId ? await db.get('service_variations', `service_id=eq.${newSvcId}&select=id,name`) : [];
  check('catálogo: variações do serviço novo gravadas', vars.length === 2, JSON.stringify(vars.map((v) => v.name)));
  const [bSvc] = await db.get('services', `id=eq.${foreignId}&select=studio_id,title`);
  check('catálogo: id de serviço de OUTRO estúdio não é "roubado" (vira serviço novo)', bSvc.studio_id === B.id && bSvc.title !== 'Tentativa de roubo', JSON.stringify(bSvc));
  const hidden = after.find((s) => s.title === 'Só no catálogo E2E');
  check('catálogo: "só no catálogo" fica fora do agendamento (bookable=false)', hidden && hidden.bookable === false);
  if (hidden) {
    const avH = await http('GET', `/api/scheduling/availability?slug=${C.slug}&service_id=${hidden.id}&date=${day}`, { ip: newIp() });
    check('catálogo: serviço "só no catálogo" não pode ser agendado', avH.status === 404, String(avH.status));
  }
  const cd2 = await catalogDataFrom(C);
  const w3 = await http('POST', '/api/catalog/save', { ip: newIp(), body: { slug: C.slug, edit_token: tok.edit_token, catalogData: cd2 } });
  check('catálogo: salvar 2× seguidas não duplica serviços', w3.status === 200 && (await db.count('services', `studio_id=eq.${C.id}`)) === after.length);
  ctx.C.newSvcId = newSvcId;

  // ---- primeiros passos
  const ob = (body) => http('POST', '/api/professional/onboarding', { jar: C.jar, ip: newIp(), body: { slug: C.slug, ...body } });
  check('primeiros passos: WhatsApp sem DDD → 400', (await ob({ action: 'whatsapp', whatsapp: '99999999' })).status === 400);
  const o2 = await ob({ action: 'whatsapp', whatsapp: '(62) 99999-0000' });
  const [ow] = await db.get('studios', `id=eq.${C.id}&select=whatsapp,onboarding_steps`);
  check('primeiros passos: WhatsApp salvo no formato padrão', o2.status === 200 && /^55?62999990000$/.test(ow.whatsapp || ''), ow.whatsapp);
  check('primeiros passos: marcar passo válido', (await ob({ action: 'mark', step: 'menu' })).status === 200);
  check('primeiros passos: passo inexistente → 400', (await ob({ action: 'mark', step: 'hackear' })).status === 400);
  check('primeiros passos: ação inválida → 400', (await ob({ action: 'apagar' })).status === 400);
}
