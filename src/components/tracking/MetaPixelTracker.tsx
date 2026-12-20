import Script from 'next/script';

/** Pixel da Meta do LashAgenda v2 (F15.2, 2026-12-17).
 *
 *  Carrega o script oficial (fbevents.js) e dispara o PageView. Os eventos do
 *  funil (Lead na prévia, AddToCart no clique em ativar) já são enviados por
 *  `trackPixel` em `self-serve-v2/funnel.ts`; InitiateCheckout e Purchase
 *  ficam com a Cakto (pixel configurado no produto).
 *
 *  REGRA DE SAÚDE E PIXEL (DECISOES_DE_PRODUTO.md, seção 5): montar SÓ nas
 *  páginas de venda (`LashLandingEntry`: `/`, `/lash`, `/lashc`). Nunca no
 *  layout raiz, no app da profissional nem no catálogo `/c/` — o pixel do v1
 *  foi restringido pela Meta por ver termos de saúde.
 *
 *  `autoConfig` desligado (2026-12-20): sem isso a Meta lia o texto dos botões
 *  sozinha e criava um "Subscribe" a cada clique em "ATIVAR MENSAL". Só saem
 *  os eventos que o código manda.
 *
 *  O número vem de `NEXT_PUBLIC_META_PIXEL_ID` (Vercel). Sem ele, ou com algo
 *  que não seja só dígitos, nada é carregado. */
const PIXEL_ID = (process.env.NEXT_PUBLIC_META_PIXEL_ID ?? '').trim();

export function MetaPixelTracker() {
  if (!/^\d{6,20}$/.test(PIXEL_ID)) return null;
  return (
    <>
      <Script
        id="meta-pixel-base"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;
n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;
s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script',
'https://connect.facebook.net/en_US/fbevents.js');
fbq('set','autoConfig',false,'${PIXEL_ID}');
fbq('init','${PIXEL_ID}');
fbq('track','PageView');`,
        }}
      />
      <noscript>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img height="1" width="1" style={{ display: 'none' }} src={`https://www.facebook.com/tr?id=${PIXEL_ID}&ev=PageView&noscript=1`} alt="" />
      </noscript>
    </>
  );
}
