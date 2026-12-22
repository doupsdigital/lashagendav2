'use client';

import React from 'react';
import { PLANOS_NA_PAGINA } from '@/lib/planos-na-pagina';
import { DoisPlanos } from './planos/dois-planos';
import { PlanoAnual } from './planos/plano-anual';
import { PlanoMensal } from './planos/plano-mensal';
import { firstName, formatHoursMinutes, useRemaining, type CaktoPlanKey, type FunnelPreview } from './funnel';

interface SelfServeOfferProps {
  preview: FunnelPreview | null;
  onCheckout: (plan: CaktoPlanKey) => void;
}

/** Oferta da página `/lash` (2026-11-17): Anual no Pix em destaque (o que a
 *  dona quer estimular) e Mensal (cartão ou Pix, U1) com "cancele quando quiser" bem
 *  visível. Desde 2026-12-15 o Mensal vem primeiro (em cima no celular, à
 *  esquerda no computador) e o Anual logo abaixo — pedido da dona. Personalizada quando já existe prévia (nome + tempo restante).
 *  Desde 2026-12-22 os cartões saem de `planos/`, conforme a chave
 *  `PLANOS_NA_PAGINA` (teste de plano da campanha). */
export const SelfServeOffer: React.FC<SelfServeOfferProps> = ({ preview, onCheckout }) => {
  const remaining = useRemaining(preview?.expiresAt, 30_000);
  // Os planos que se abriam com a rolagem saíram em 2026-12-21 (pedido da
  // dona: não ficou bom no celular). Os cartões ficam parados no lugar.

  return (
    <section id="oferta" className="lp-pricing-section lp-ss-offer">
      <div className="lp-container">
        <div className="lp-pricing-header-title" data-reveal>
          {preview ? (
            <>
              <p className="lp-ss-offer-kicker">
                {remaining !== null && remaining > 0
                  ? `Seu catálogo está guardado por mais ${formatHoursMinutes(remaining)}`
                  : 'Seu catálogo está guardado'}
              </p>
              <h2 className="lp-section-title">
                {firstName(preview.name)}, ative seu catálogo e comece a usar hoje
              </h2>
              <div className="lp-ss-link-pill lp-ss-link-pill--center">
                <span className="lp-ss-link-dot" aria-hidden="true" />
                {preview.displayUrl}
              </div>
            </>
          ) : (
            <h2 className="lp-section-title">Ative seu LashAgenda</h2>
          )}
        </div>

        {PLANOS_NA_PAGINA === 'plano-mensal' ? (
          <PlanoMensal onCheckout={onCheckout} />
        ) : PLANOS_NA_PAGINA === 'plano-anual' ? (
          <PlanoAnual onCheckout={onCheckout} />
        ) : (
          <DoisPlanos onCheckout={onCheckout} />
        )}
      </div>
    </section>
  );
};
