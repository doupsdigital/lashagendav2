// Limpeza dos dados da bateria end-to-end no banco de DEV.
//   node scripts/e2e/cleanup.mjs           → só mostra o que seria apagado
//   node scripts/e2e/cleanup.mjs --apply   → apaga
//   node scripts/e2e/cleanup.mjs --apply --all → apaga também o "estúdio cheio"
// Mantém o estúdio marcado em manifest.keep (o "estúdio cheio"), a menos que --all.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { safetyCheck, db, auth, manifest, OUT } from './lib.mjs';

safetyCheck();
const APPLY = process.argv.includes('--apply');
const ALL = process.argv.includes('--all');
const keep = ALL ? null : manifest.keep || null;
const ORDER_RE = /^(e2e|anual|cb|ciclo|compra|duplo|orfao|pro|pro2|recusa|renova|sem|sem2|tarde)-\d{13}-[0-9a-f]{6}$/;
const chunk = (arr, n) => Array.from({ length: Math.ceil(arr.length / n) }, (_, i) => arr.slice(i * n, i * n + n));

// estúdios do teste: os do manifesto + qualquer um com nome "E2E ..." (pega sobras de rodadas interrompidas)
const byName = await db.get('studios', 'or=(owner_name.like.E2E*,studio_name.like.E2E*)&select=id');
const ids = [...new Set([...manifest.studios, ...byName.map((s) => s.id)])].filter((id) => id !== keep);
const rows = [];
for (const c of chunk(ids, 50)) rows.push(...(await db.get('studios', `id=in.(${c.join(',')})&select=id,slug,auth_user_id,owner_name,studio_name`)));
const guard = rows.filter((r) => !/^E2E /.test(r.owner_name || '') && !/^E2E /.test(r.studio_name || '') && !manifest.studios.includes(r.id));
if (guard.length) throw new Error(`ABORTADO: estúdios fora do teste na lista: ${guard.map((g) => g.slug).join(', ')}`);
const slugs = new Set(rows.map((r) => r.slug));
const keepSlug = keep ? (await db.get('studios', `id=eq.${keep}&select=slug`))[0]?.slug : null;
const authIds = [...new Set([...manifest.authUsers, ...rows.map((r) => r.auth_user_id).filter(Boolean)])];

const events = (await db.get('cakto_events', 'select=id,cakto_order_id,slug&limit=10000')).filter((e) => e.slug !== keepSlug || !keepSlug).filter((e) => ORDER_RE.test(e.cakto_order_id || '') || slugs.has(e.slug));
const since = manifest.startedAt;
const previewLogs = since ? await db.count('preview_log', `created_at=gte.${since}`) : 0;
const rlCount = await db.count('rate_limits', 'key=like.*:10.*', 'key');

console.log(`Estúdios de teste: ${rows.length} (mantido: ${keep || 'nenhum'})`);
console.log(`Usuários de login (Auth): ${authIds.length}`);
console.log(`Avisos da Cakto de teste: ${events.length}`);
console.log(`Registros de prévia desde ${since}: ${previewLogs}`);
console.log(`Limites de tentativas dos IPs simulados: ${rlCount}`);
if (!APPLY) { console.log('\n(só conferência — rode com --apply para apagar)'); process.exit(0); }

let apptDeleted = 0;
for (const c of chunk(rows.map((r) => r.id), 20)) {
  apptDeleted += (await db.del('appointments', `studio_id=in.(${c.join(',')})`)).length;
  await db.del('studios', `id=in.(${c.join(',')})`);
}
for (const id of authIds) await auth.deleteUser(id);
for (const c of chunk(events.map((e) => e.id), 100)) await db.del('cakto_events', `id=in.(${c.join(',')})`);
if (since) await db.del('preview_log', `created_at=gte.${since}`);
await db.del('rate_limits', 'key=like.*:10.*');

console.log(`\nApagados: ${rows.length} estúdios, ${apptDeleted} agendamentos, ${authIds.length} logins, ${events.length} avisos, ${rlCount} limites.`);
const left = await db.get('studios', 'or=(owner_name.like.E2E*,studio_name.like.E2E*)&select=id,slug');
console.log(`Sobrou com nome "E2E": ${left.length}${left.length ? ` (${left.map((l) => l.slug).join(', ')})` : ''}`);
manifest.studios = keep ? [keep] : [];
manifest.authUsers = [];
writeFileSync(join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2));
