// Testes da origem do anúncio — `node scripts/test-ad-origin.mjs`.
import { adOriginFromSearch, applyAdOrigin, cleanAdOrigin, pickAdOrigin, studioCheckoutRef, utmOnly } from '../src/lib/ad-origin.ts';

let failures = 0;
function check(name, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}`);
  if (!ok) {
    failures += 1;
    console.log('     esperado:', JSON.stringify(expected), '| veio:', JSON.stringify(actual));
  }
}

const ad = { utm_source: 'meta', utm_campaign: '[LASHAGENDA] Lash · Prévias', utm_content: '03-avisos' };
const click = { ...ad, fbclid: 'IwAR0_a-b.c' };

check('lê do endereço só o que conhece', adOriginFromSearch(`?${new URLSearchParams({ ...click, code: 'x', tema: 'luxury' })}`), click);
check('lixo não entra', [null, 'x', 5, [], { utm_source: 1, fbclid: {} }].map(cleanAdOrigin), [{}, {}, {}, {}, {}]);
check('nome que a Meta não trocou é descartado', cleanAdOrigin({ utm_content: '{{ad.name}}', utm_source: 'meta' }), { utm_source: 'meta' });
check('texto longo é cortado e espaços arrumados', [cleanAdOrigin({ utm_term: 'a'.repeat(400) }).utm_term.length, cleanAdOrigin({ utm_term: ' a\n  b ' }).utm_term], [150, 'a b']);
check('código do clique estranho ou enorme não entra', [cleanAdOrigin({ fbclid: '<script>' }), cleanAdOrigin({ fbclid: 'a'.repeat(501) })], [{}, {}]);
check('anúncio novo no endereço vale mais que o guardado', pickAdOrigin({ utm_content: 'novo' }, ad), { utm_content: 'novo' });
check('voltou sem nada no endereço: usa o guardado', pickAdOrigin({}, click), click);
check('clique solto não apaga o anúncio guardado', pickAdOrigin({ fbclid: 'x' }, ad), ad);
check('clique solto sem nada guardado: vale ele', pickAdOrigin({ fbclid: 'x' }, {}), { fbclid: 'x' });
check('registro das prévias fica sem o clique', utmOnly(click), ad);

const url = new URL('https://pay.cakto.com.br/abc?sck=K1');
applyAdOrigin(url, click);
check('link da Cakto: mantém o código e leva a origem', [url.searchParams.get('sck'), url.searchParams.get('utm_campaign'), url.searchParams.get('fbclid')], ['K1', ad.utm_campaign, click.fbclid]);
const plain = new URL('https://pay.cakto.com.br/abc');
applyAdOrigin(plain, null);
check('sem origem: link intacto', plain.toString(), 'https://pay.cakto.com.br/abc');

const ref = (plan_status, ad_origin = ad) => studioCheckoutRef({ plan_status, preview_code: 'K1', ad_origin }).origin;
check('só quem nunca pagou leva a origem', ['preview', 'trial', 'active', 'canceled', 'suspended'].map((s) => Boolean(ref(s))), [true, true, false, false, false]);
check('antes do SQL (sem a coluna): sem origem, com o código', studioCheckoutRef({ plan_status: 'trial', preview_code: 'K1' }), { code: 'K1', origin: null });

console.log(failures ? `\n${failures} caso(s) falharam.` : '\nTodos os casos passaram.');
process.exit(failures ? 1 : 0);
