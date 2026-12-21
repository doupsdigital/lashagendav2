'use client';

import React from 'react';
import { CAKTO_ANUAL_PRICE, CAKTO_MENSAL_PRICE } from '@/lib/pricing';
import { firstName, formatHoursMinutes, useRemaining, type CaktoPlanKey, type FunnelPreview } from './funnel';

interface SelfServeOfferProps {
  preview: FunnelPreview | null;
  onCheckout: (plan: CaktoPlanKey) => void;
}

function brl(value: number): string {
  return value.toFixed(2).replace('.', ',');
}

const CHECK = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const ANNUAL_PER_MONTH = CAKTO_ANUAL_PRICE / 12;
const ANNUAL_SAVINGS = CAKTO_MENSAL_PRICE * 12 - CAKTO_ANUAL_PRICE;

/** Oferta da página `/lash` (2026-11-17): Anual no Pix em destaque (o que a
 *  dona quer estimular) e Mensal (cartão ou Pix, U1) com "cancele quando quiser" bem
 *  visível. Desde 2026-12-15 o Mensal vem primeiro (em cima no celular, à
 *  esquerda no computador) e o Anual logo abaixo — pedido da dona. Personalizada quando já existe prévia (nome + tempo restante). */
export const SelfServeOffer: React.FC<SelfServeOfferProps> = ({ preview, onCheckout }) => {
  const remaining = useRemaining(preview?.expiresAt, 30_000);
  // Os planos que se abriam com a rolagem saíram em 2026-12-21 (pedido da
  // dona: não ficou bom no celular). Os cartões ficam parados no lugar.
  const [annualWhole, annualCents] = brl(CAKTO_ANUAL_PRICE).split(',');
  const [monthlyWhole, monthlyCents] = brl(CAKTO_MENSAL_PRICE).split(',');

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

        <div className="lp-pricing-tier-grid lp-ss-tier-grid lpv2-plans">
          {/* Mensal */}
          <div className="lp-pricing-tier-card">
            <div className="lp-tier-badge lp-tier-badge--basic">🔁 MENSAL</div>
            <h3 className="lp-tier-title">Mensal no cartão ou Pix</h3>
            <div className="lp-tier-price-box">
              <div className="lp-tier-price-main">
                <span className="lp-tier-currency">R$</span>
                <span className="lp-tier-val">{monthlyWhole}</span>
                <span className="lp-tier-cents">,{monthlyCents}</span>
                <span className="lp-tier-period">/mês</span>
              </div>
            </div>
            <div className="lp-ss-cancel-box">
              <strong>Cancele quando quiser</strong>
              <span>Sem fidelidade · sem multa</span>
            </div>
            <ul className="lp-tier-bullets">
              <li>{CHECK}<span>Pague pouco por mês para testar com suas clientes</span></li>
              <li>{CHECK}<span>Catálogo e agendamento pelo seu link</span></li>
              <li>{CHECK}<span>App com agenda, clientes e faturamento</span></li>
              <li>{CHECK}<span>Ativação na hora</span></li>
            </ul>
            <button type="button" className="lp-btn lp-btn--primary lp-ss-btn-block" onClick={() => onCheckout('mensal')}>
              ATIVAR MENSAL
            </button>
          </div>

          {/* Garantia de 30 dias (2026-12-21, análise do dia 1 da campanha): tira o
              risco de pagar antes de usar com cliente de verdade. 30 dias por
              conta da dona (a lei pede 7, CDC art. 49). Selo dourado entre os
              dois cartões; no computador, embaixo dos dois. */}
          <div className="lp-ss-guarantee" data-reveal>
            <div className="lp-ss-guarantee-seal" aria-hidden="true">
              <strong>30</strong>
              <span>dias</span>
            </div>
            <div className="lp-ss-guarantee-body">
              <p className="lp-ss-guarantee-kicker">Risco zero para você</p>
              <h3 className="lp-ss-guarantee-title">Garantia de 30 dias</h3>
              <p className="lp-ss-guarantee-text">
                Use com suas clientes de verdade por 30 dias. Se não gostar, <strong>devolvemos 100% do seu dinheiro</strong>.
                Sem perguntas, sem burocracia.
              </p>
            </div>
          </div>

          {/* Anual — destaque */}
          <div className="lp-pricing-tier-card lp-pricing-tier-card--vip">
            <div className="lp-tier-badge lp-tier-badge--vip">⭐ MAIS VANTAJOSO</div>
            <h3 className="lp-tier-title">Anual no Pix</h3>
            <div className="lp-tier-price-box">
              <div className="lp-tier-price-main">
                <span className="lp-tier-currency">R$</span>
                <span className="lp-tier-val">{annualWhole}</span>
                <span className="lp-tier-cents">,{annualCents}</span>
                <span className="lp-tier-period">/ano</span>
              </div>
              <div className="lp-tier-price-sub">= R$ {brl(ANNUAL_PER_MONTH)} por mês</div>
            </div>
            <p className="lp-ss-savings">Economize R$ {brl(ANNUAL_SAVINGS)} no ano</p>
            <ul className="lp-tier-bullets">
              <li>{CHECK}<span><strong>Pague uma vez no Pix, sem mensalidade</strong></span></li>
              <li>{CHECK}<span>Catálogo e agendamento pelo seu link, por 12 meses</span></li>
              <li>{CHECK}<span>App com agenda, clientes e faturamento</span></li>
              <li>{CHECK}<span>Aviso no celular a cada agendamento</span></li>
              <li>{CHECK}<span>Ativação na hora, assim que o Pix cair</span></li>
            </ul>
            <button type="button" className="lp-btn lp-btn--primary lp-ss-btn-block lp-tier-cta-pulse" onClick={() => onCheckout('anual')}>
              ATIVAR COM PIX
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
