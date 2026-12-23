/** Origem do anúncio que trouxe a pessoa (2026-12-23). Arquivo puro (sem
 *  imports): roda no navegador, no servidor e em `scripts/test-ad-origin.mjs`.
 *
 *  A página de venda lê do endereço, a prévia guarda no banco e os botões de
 *  assinar (página, app e e-mails) devolvem à Cakto. Assim a venda feita dias
 *  depois do teste grátis ainda sabe de qual anúncio veio, sem pixel no app. */

export const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'] as const;
const ORIGIN_KEYS = [...UTM_KEYS, 'fbclid'] as const;
type OriginKey = (typeof ORIGIN_KEYS)[number];

/** `utm_campaign` = campanha, `utm_term` = conjunto, `utm_content` = anúncio
 *  (docs/marketing/TEXTOS_ANUNCIOS_F15_3.md); `fbclid` = código do clique. */
export type AdOrigin = Partial<Record<OriginKey, string>>;

/** O que vai no link do checkout: o código do estúdio (`sck`) e a origem. */
export interface CheckoutRef {
  code: string | null;
  origin?: AdOrigin | null;
}

/** Origem só para quem nunca pagou: renovação e troca de plano de cliente não
 *  são venda do anúncio. */
export function studioCheckoutRef(studio: { plan_status: string; preview_code: string | null; ad_origin?: AdOrigin | null }): CheckoutRef {
  const neverPaid = studio.plan_status === 'preview' || studio.plan_status === 'trial';
  return { code: studio.preview_code, origin: neverPaid ? (studio.ad_origin ?? null) : null };
}

const MAX_UTM = 150;
const MAX_CLICK_ID = 500;

/** Só as chaves conhecidas, em texto curto. Vem do navegador: nada além
 *  disso entra no banco. `{{ad.name}}` = a Meta não trocou o nome. */
export function cleanAdOrigin(input: unknown): AdOrigin {
  const out: AdOrigin = {};
  if (!input || typeof input !== 'object') return out;
  const raw = input as Record<string, unknown>;
  for (const key of ORIGIN_KEYS) {
    const value = raw[key];
    if (typeof value !== 'string') continue;
    if (key === 'fbclid') {
      if (value.length <= MAX_CLICK_ID && /^[\w.-]+$/.test(value)) out.fbclid = value;
      continue;
    }
    const text = Array.from(value.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim()).slice(0, MAX_UTM).join('');
    if (text && !text.includes('{{')) out[key] = text;
  }
  return out;
}

export function adOriginFromSearch(search: string): AdOrigin {
  return cleanAdOrigin(Object.fromEntries(new URLSearchParams(search)));
}

export function hasUtm(origin: AdOrigin): boolean {
  return UTM_KEYS.some((key) => Boolean(origin[key]));
}

/** Qual origem vale: a do endereço de agora, se veio de um anúncio marcado;
 *  senão a guardada no aparelho. Um clique solto (só `fbclid`, como o link do
 *  perfil) não apaga o anúncio que trouxe ela antes. */
export function pickAdOrigin(current: AdOrigin, stored: AdOrigin): AdOrigin {
  if (hasUtm(current)) return current;
  return Object.keys(stored).length ? stored : current;
}

/** Sem o código do clique: é o que fica no registro das prévias. */
export function utmOnly(origin: AdOrigin): AdOrigin {
  const rest = { ...origin };
  delete rest.fbclid;
  return rest;
}

export function applyAdOrigin(url: URL, origin: AdOrigin | null | undefined): void {
  for (const [key, value] of Object.entries(cleanAdOrigin(origin))) url.searchParams.set(key, value);
}
