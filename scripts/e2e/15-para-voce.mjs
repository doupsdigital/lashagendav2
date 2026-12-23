// 15 — Cartão "Para você" no Início: quem vê e com qual produto (o cartão monta no navegador; aqui confere o que o servidor manda).
import { suite, check, http, db, newIp, buyStudio, setHours, setRules, STD_HOURS, services, spDate, spWeekday, spInstant } from './lib.mjs';

import { FOR_YOU_AVAILABLE } from '../../src/lib/for-you-products.ts';

const DAY = 86400e3;
const iso = (d) => new Date(Date.now() + d * DAY).toISOString();

export default async function run() {
  suite('15 Para você');
  const S = await buyStudio('Vitrine');
  const patch = (body) => db.patch('studios', `id=eq.${S.id}`, body);
  const first = async (query = '') => {
    const r = await http('GET', `/app/${S.slug}/inicio${query}`, { jar: S.jar });
    if (r.status !== 200) throw new Error(`início: ${r.status}`);
    return r.text.replace(/\\"/g, '"').match(/"order":\["([a-z-]+)"/)?.[1] ?? null;
  };
  // Só entram os produtos com `available: true`; nenhum no ar, nada aparece.
  const live = FOR_YOU_AVAILABLE.map((p) => p.key);
  const expected = (...order) => order.find((k) => live.includes(k)) ?? null;
  const menu = await http('GET', `/app/${S.slug}/para-voce`, { jar: S.jar });
  check('tela Para você: abre só com algum produto no ar', live.length ? menu.status === 200 && menu.text.includes('Para você crescer como lash') : !menu.text.includes('Para você crescer como lash'), String(menu.status));
  // Barra de baixo: "Para você" com produto no ar; Clientes continua a um toque do Início.
  const home = await http('GET', `/app/${S.slug}/inicio`, { jar: S.jar });
  const links = (h) => home.text.includes(`href="/app/${S.slug}/${h}"`);
  check('Início leva a Clientes; barra leva a Para você só com produto no ar', links('clientes') && links('para-voce') === live.length > 0 && !home.text.includes('Faturado hoje'));
  check('acabou de assinar: não aparece', (await first()) === null);
  await patch({ created_at: iso(-4) });
  check('assinante no 4º dia: Agenda Lotada primeiro (se no ar)', (await first()) === expected('agenda-lotada', 'lashbox', 'manual-lash'));

  await setHours(S, STD_HOURS);
  await setRules(S, { booking_mode: 'auto', min_notice_minutes: 0 });
  const [svc] = await services(S);
  const day = [3, 4, 5, 6, 7].map((i) => spDate(i)).find((d) => spWeekday(d) >= 1 && spWeekday(d) <= 5);
  const bk = await http('POST', '/api/scheduling/book', { ip: newIp(), body: { slug: S.slug, items: [{ service_id: svc.id }], starts_at: spInstant(day, '09:00'), client_name: 'Cliente Teste', client_whatsapp: '11981230301' } });
  check('preparo: cliente agendou', bk.json?.success, String(bk.status));
  check('já recebe agendamentos: LashBox primeiro (se no ar)', (await first()) === expected('lashbox', 'agenda-lotada', 'manual-lash'));

  await patch({ plan_status: 'trial', trial_started_at: iso(-3), paid_until: iso(4) });
  check('teste grátis sem os passos prontos: não aparece', (await first()) === null);
  await patch({ paid_until: iso(-5) });
  check('teste acabado: não aparece', (await first()) === null);
  await Promise.all(['agenda-lotada', 'lashbox', 'manual-lash'].map(async (k) => {
    const r = await http('GET', `/para-voce/${k}-1.webp`, {});
    check(`imagem de ${k} abre`, r.status === 200, String(r.status));
  }));
}
