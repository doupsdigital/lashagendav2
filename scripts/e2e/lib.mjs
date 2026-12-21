// Base da bateria end-to-end (sem navegador). Roda SÓ contra o servidor local
// e o Supabase de DEV — ver scripts/e2e/README.md. Nunca imprime segredos
// (edit_token, senhas, chaves).
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHmac, randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

export const HERE = dirname(fileURLToPath(import.meta.url));
export const ROOT = join(HERE, '..', '..');
export const OUT = join(HERE, 'out');
mkdirSync(OUT, { recursive: true });

export const BASE = process.env.E2E_BASE_URL || 'http://localhost:3002';
const SUPA = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

// ---------------------------------------------------------------- trava
export function safetyCheck() {
  if (!SUPA || !KEY) throw new Error('Variáveis do Supabase de dev ausentes (carregue .env.development.local).');
  if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) throw new Error(`Servidor alvo não é local: ${BASE}`);
  const prodFile = join(ROOT, '.env.prod');
  if (existsSync(prodFile)) {
    const prodUrl = (readFileSync(prodFile, 'utf8').match(/^NEXT_PUBLIC_SUPABASE_URL=(.*)$/m) || [])[1]?.trim();
    if (prodUrl && prodUrl === SUPA) throw new Error('ABORTADO: o Supabase configurado é o de PRODUÇÃO.');
  }
  for (const k of ['PROFESSIONAL_SESSION_SECRET', 'CAKTO_WEBHOOK_SECRET', 'ADMIN_PASSWORD']) {
    if (!process.env[k]) throw new Error(`Variável ${k} ausente.`);
  }
}

// ---------------------------------------------------------------- resultados
const results = [];
let currentSuite = '-';
export function suite(name) {
  currentSuite = name;
  console.log(`\n=== ${name}`);
}
/** Registra um caso. `ok` true/false; `detail` curto (nunca segredos). */
export function check(name, ok, detail = '') {
  const r = { suite: currentSuite, name, ok: Boolean(ok), detail: typeof detail === 'string' ? detail : JSON.stringify(detail) };
  results.push(r);
  console.log(`${r.ok ? 'OK  ' : 'FAIL'} ${name}${r.ok || !r.detail ? '' : ` — ${r.detail.slice(0, 300)}`}`);
  return r.ok;
}
/** Observação (não é falha): número, tempo, comportamento a registrar. */
export function note(name, detail) {
  results.push({ suite: currentSuite, name, ok: null, detail: typeof detail === 'string' ? detail : JSON.stringify(detail) });
  console.log(`NOTE ${name} — ${typeof detail === 'string' ? detail : JSON.stringify(detail)}`);
}
export function saveResults(extra = {}) {
  const total = results.filter((r) => r.ok !== null);
  const summary = { total: total.length, ok: total.filter((r) => r.ok).length, fail: total.filter((r) => !r.ok).length, notes: results.filter((r) => r.ok === null).length };
  writeFileSync(join(OUT, 'resultados.json'), JSON.stringify({ at: new Date().toISOString(), summary, ...extra, results }, null, 2));
  return summary;
}

// ---------------------------------------------------------------- manifesto
const MANIFEST = join(OUT, 'manifest.json');
export const manifest = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, 'utf8')) : { studios: [], authUsers: [], startedAt: new Date().toISOString() };
export function remember(kind, value) {
  if (!manifest[kind].includes(value)) manifest[kind].push(value);
  writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2));
}

// ---------------------------------------------------------------- IPs
// Começa num ponto aleatório de ~16 milhões: rodadas seguidas não repetem IP (limites por IP duram até 1h).
let ipCounter = Math.floor(Math.random() * 15_000_000);
/** IP novo por "pessoa" simulada (o servidor lê x-forwarded-for). */
export function newIp() {
  ipCounter += 1;
  return `10.${Math.floor(ipCounter / 62500) % 250}.${Math.floor(ipCounter / 250) % 250}.${(ipCounter % 250) + 1}`;
}

// ---------------------------------------------------------------- HTTP
export class Jar {
  constructor() { this.c = {}; }
  set(name, value) { this.c[name] = value; }
  header() { return Object.entries(this.c).map(([k, v]) => `${k}=${v}`).join('; '); }
  absorb(res) {
    const raw = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
    for (const line of raw) {
      const [pair] = line.split(';');
      const i = pair.indexOf('=');
      const name = pair.slice(0, i).trim();
      const value = pair.slice(i + 1).trim();
      if (/max-age=0|expires=thu, 01 jan 1970/i.test(line) || value === '') delete this.c[name];
      else this.c[name] = value;
    }
  }
}

/** Chamada HTTP. Devolve { status, json, text, ms, headers, location }. */
export async function http(method, path, { body, jar, ip, headers = {}, redirect = 'manual', raw = false } = {}) {
  const h = { ...headers };
  if (ip) h['x-forwarded-for'] = ip;
  if (jar && jar.header()) h.cookie = jar.header();
  let payload;
  if (body !== undefined) {
    if (raw) payload = body;
    else { payload = JSON.stringify(body); h['content-type'] = 'application/json'; }
  }
  const t0 = performance.now();
  const res = await fetch(BASE + path, { method, headers: h, body: payload, redirect });
  const text = await res.text();
  const ms = Math.round(performance.now() - t0);
  if (jar) jar.absorb(res);
  let json = null;
  try { json = JSON.parse(text); } catch { /* página HTML */ }
  return { status: res.status, json, text, ms, headers: res.headers, location: res.headers.get('location') };
}

// ---------------------------------------------------------------- banco (service role)
const H = () => ({ apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' });
export const db = {
  async get(table, query) {
    const r = await fetch(`${SUPA}/rest/v1/${table}?${query}`, { headers: H() });
    if (!r.ok) throw new Error(`db.get ${table}: ${r.status} ${(await r.text()).slice(0, 200)}`);
    return r.json();
  },
  async count(table, query, col = 'id') {
    const r = await fetch(`${SUPA}/rest/v1/${table}?${query}&select=${col}`, { headers: { ...H(), Prefer: 'count=exact', Range: '0-0' } });
    const cr = r.headers.get('content-range') || '';
    return Number(cr.split('/')[1] || 0);
  },
  async patch(table, query, body) {
    const r = await fetch(`${SUPA}/rest/v1/${table}?${query}`, { method: 'PATCH', headers: { ...H(), Prefer: 'return=representation' }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error(`db.patch ${table}: ${r.status} ${(await r.text()).slice(0, 200)}`);
    return r.json();
  },
  async insert(table, rows) {
    const r = await fetch(`${SUPA}/rest/v1/${table}`, { method: 'POST', headers: { ...H(), Prefer: 'return=representation' }, body: JSON.stringify(rows) });
    if (!r.ok) throw new Error(`db.insert ${table}: ${r.status} ${(await r.text()).slice(0, 300)}`);
    return r.json();
  },
  async del(table, query) {
    const r = await fetch(`${SUPA}/rest/v1/${table}?${query}`, { method: 'DELETE', headers: { ...H(), Prefer: 'return=representation' } });
    if (!r.ok) throw new Error(`db.del ${table}: ${r.status} ${(await r.text()).slice(0, 200)}`);
    return r.json();
  },
  async rpc(fn, args) {
    const r = await fetch(`${SUPA}/rest/v1/rpc/${fn}`, { method: 'POST', headers: H(), body: JSON.stringify(args) });
    return { status: r.status, json: await r.json().catch(() => null) };
  },
};

/** Supabase Auth (admin) — criar/apagar usuários de teste. */
export const auth = {
  async deleteUser(id) {
    const r = await fetch(`${SUPA}/auth/v1/admin/users/${id}`, { method: 'DELETE', headers: H() });
    return r.status;
  },
  async signIn(email, password) {
    const r = await fetch(`${SUPA}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    return { status: r.status, json: await r.json().catch(() => null) };
  },
};

// ---------------------------------------------------------------- sessões
/** Cookie de sessão forjado com a chave certa (só para testes de cookie). */
export function signedSession(slug, expiresAt = Date.now() + 3600e3) {
  const sig = createHmac('sha256', process.env.PROFESSIONAL_SESSION_SECRET).update(`${slug}.${expiresAt}`).digest('hex');
  return `${slug}.${expiresAt}.${sig}`;
}

/** Login real pelo link mágico (edit_token lido do banco, nunca impresso). */
export async function loginStudio(slug) {
  const [row] = await db.get('studios', `slug=eq.${slug}&select=edit_token`);
  const jar = new Jar();
  const r = await http('GET', `/api/professional/login?slug=${slug}&token=${encodeURIComponent(row.edit_token)}`, { jar, ip: newIp() });
  if (r.status !== 307 && r.status !== 302 && r.status !== 303) throw new Error(`login ${slug} falhou: ${r.status}`);
  return jar;
}

export async function adminLogin() {
  const jar = new Jar();
  const r = await http('POST', '/api/admin/login', { jar, ip: newIp(), body: { password: process.env.ADMIN_PASSWORD } });
  if (r.status !== 200) throw new Error(`admin login falhou: ${r.status}`);
  return jar;
}

// ---------------------------------------------------------------- Cakto
export const PRODUCT = { mensal: 'teste-mensal', anual: 'teste-anual', pro: 'e2e-pro' };
export async function webhook(event, data, { secret = process.env.CAKTO_WEBHOOK_SECRET } = {}) {
  return http('POST', '/api/billing/cakto-webhook', { ip: newIp(), body: { secret, event, data } });
}
export function orderId(prefix = 'e2e') {
  return `${prefix}-${Date.now()}-${randomBytes(3).toString('hex')}`;
}

// ---------------------------------------------------------------- fluxo de compra
const RUN = Date.now().toString(36).slice(-4);
let nameCounter = 0;
/** Nome único por execução ("E2E Xyzwb Ana"), sem dígitos longos (regra da prévia). */
export function uniqueName(first) {
  nameCounter += 1;
  const letters = 'abcdefghij';
  const tag = `${RUN}${nameCounter}`.replace(/\d/g, (d) => letters[Number(d)]);
  // O sufixo vem na 2ª palavra: o link (2 primeiras palavras) fica único a cada rodada.
  return `E2E ${tag.charAt(0).toUpperCase()}${tag.slice(1)} ${first}`;
}

/** Prévia pelo site + compra aprovada na Cakto (com sck) = estúdio ativo. */
export async function buyStudio(first, { plan = 'mensal', email } = {}) {
  const name = uniqueName(first);
  const ip = newIp();
  const prev = await http('POST', '/api/preview/create', { ip, body: { name } });
  if (!prev.json?.success) throw new Error(`prévia falhou (${prev.status}): ${prev.json?.message}`);
  const [row] = await db.get('studios', `slug=eq.${prev.json.slug}&select=id,slug`);
  remember('studios', row.id);
  const oid = orderId('compra');
  const wh = await webhook('purchase_approved', {
    id: oid,
    product: { id: PRODUCT[plan] },
    customer: { name, email: email || `${prev.json.slug}@example.com` },
    sck: prev.json.previewCode,
    subscription: { id: `assin-${oid}` },
    paidAt: new Date().toISOString(),
  });
  if (!wh.json?.ok) throw new Error(`compra falhou: ${wh.json?.message}`);
  const jar = await loginStudio(prev.json.slug);
  return { id: row.id, slug: prev.json.slug, name, previewCode: prev.json.previewCode, orderId: oid, jar };
}

// ---------------------------------------------------------------- datas (São Paulo, UTC-3)
export function spDate(offsetDays = 0) {
  const d = new Date(Date.now() - 3 * 3600e3 + offsetDays * 86400e3);
  return d.toISOString().slice(0, 10);
}
export function spWeekday(dateStr) {
  return new Date(`${dateStr}T12:00:00-03:00`).getUTCDay();
}
export function spInstant(dateStr, hhmm) {
  return new Date(`${dateStr}T${hhmm}:00-03:00`).toISOString();
}
/** Próxima data (a partir de amanhã + `minOffset`) que cai no dia da semana pedido. */
export function nextWeekday(weekday, minOffset = 1) {
  for (let i = minOffset; i < minOffset + 8; i++) if (spWeekday(spDate(i)) === weekday) return spDate(i);
  throw new Error('sem data');
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const round2 = (n) => Math.round(n * 100) / 100;

// ---------------------------------------------------------------- configuração rápida
/** Grava a grade de horários pela API (como a tela faz). */
export async function setHours(S, hours) {
  return http('PUT', '/api/professional/business-hours', { jar: S.jar, ip: newIp(), body: { slug: S.slug, hours } });
}
/** Seg–sex 09–12 e 13–18, sáb 09–13 (com almoço). */
export const STD_HOURS = [1, 2, 3, 4, 5]
  .flatMap((w) => [{ weekday: w, start_time: '09:00', end_time: '12:00' }, { weekday: w, start_time: '13:00', end_time: '18:00' }])
  .concat([{ weekday: 6, start_time: '09:00', end_time: '13:00' }]);
/** Regras de agendamento pela API: lê as atuais do banco e troca só o que veio. */
export async function setRules(S, partial) {
  const [cur] = await db.get('studios', `id=eq.${S.id}&select=booking_mode,whatsapp_button_enabled,min_notice_minutes,booking_window_days,cancellation_notice_hours,post_booking_message`);
  const body = { slug: S.slug, ...cur, post_booking_message: cur.post_booking_message || '', ...partial };
  return http('PUT', '/api/professional/booking-rules', { jar: S.jar, ip: newIp(), body });
}
export async function services(S) {
  return db.get('services', `studio_id=eq.${S.id}&select=id,title,duration_minutes,price,bookable,active&order=position`);
}
/** Marca o estúdio que a limpeza deve manter (o "estúdio cheio"). */
export function setKeep(id) {
  manifest.keep = id;
  writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2));
}
