'use client';

import React from 'react';
import { CAKTO_ANUAL_PRICE, CAKTO_MENSAL_PRICE } from '@/lib/pricing';
import { TRIAL_DAYS } from '@/lib/trial-rules';
import type { CaktoPlanKey } from '../funnel';

/** Peças dos cartões de plano, usadas pelos três modos (`dois-planos`,
 *  `plano-mensal`, `plano-anual`). Ver `lib/planos-na-pagina.ts`. */

export interface PlanosProps {
  onCheckout: (plan: CaktoPlanKey) => void;
  /** Teste grátis; ausente = teste desligado (`lib/teste-gratis.ts`). */
  onTrial?: () => void;
}

/** Segundo caminho do cartão (2026-12-23): só contorno, para "Assinar agora"
 *  continuar sendo o principal. */
const TrialButton: React.FC<{ onTrial: () => void }> = ({ onTrial }) => (
  <>
    <button type="button" className="lp-trial-btn" onClick={onTrial}>
      Testar {TRIAL_DAYS} dias grátis
    </button>
    <p className="lp-trial-hint">Sem cartão. Você só paga se decidir assinar.</p>
  </>
);

function brl(value: number): string {
  return value.toFixed(2).replace('.', ',');
}

/** Emoji no lugar do ✓ (2026-12-22, pedido da dona: a lista estava sem graça). */
const Emoji: React.FC<{ e: string }> = ({ e }) => (
  <span className="lp-ss-bullet-emoji" aria-hidden="true">{e}</span>
);

const ANNUAL_PER_MONTH = CAKTO_ANUAL_PRICE / 12;
const ANNUAL_SAVINGS = CAKTO_MENSAL_PRICE * 12 - CAKTO_ANUAL_PRICE;

/** Selo de quando o plano aparece sozinho: "Mensal" e "Mais vantajoso" só
 *  fazem sentido na comparação entre os dois. */
const SOLO_BADGE = '⭐ ACESSO COMPLETO';

/** Mensal. `destaque`: veste as cores do Anual (preço em rosa forte, botão
 *  pulsando) — usado quando ele aparece sozinho. */
export const MonthlyCard: React.FC<PlanosProps & { destaque?: boolean }> = ({ onCheckout, onTrial, destaque = false }) => {
  const [whole, cents] = brl(CAKTO_MENSAL_PRICE).split(',');
  return (
    <div className={`lp-pricing-tier-card${destaque ? ' lp-pricing-tier-card--vip' : ''}`}>
      {destaque ? (
        <div className="lp-tier-badge lp-tier-badge--vip">{SOLO_BADGE}</div>
      ) : (
        <div className="lp-tier-badge lp-tier-badge--basic">🔁 MENSAL</div>
      )}
      <h3 className="lp-tier-title">Mensal no cartão ou Pix</h3>
      <div className="lp-tier-price-box">
        <div className="lp-tier-price-main">
          <span className="lp-tier-currency">R$</span>
          <span className="lp-tier-val">{whole}</span>
          <span className="lp-tier-cents">,{cents}</span>
          <span className="lp-tier-period">/mês</span>
        </div>
      </div>
      {/* Preço de lançamento (2026-12-22, pedido da dona, no lugar do "Cancele
          quando quiser", que desceu para a lista). São duas PROMESSAS: o Mensal
          sobe em breve, e quem já assina continua pagando este valor. */}
      <div className="lp-ss-launch-box">
        <strong>🔒 Preço de lançamento</strong>
        <span>Esse valor vai subir em breve. Assine agora e garanta o seu enquanto for assinante.</span>
      </div>
      <ul className="lp-tier-bullets">
        {/* Ancoragem de preço (2026-12-22): compara com o que ela ganha num
            atendimento, como o "menos que 1 aplicação" do teste só-anual. */}
        <li><Emoji e="💰" /><span><strong>Uma única manutenção no mês já paga o plano</strong></span></li>
        <li><Emoji e="🔗" /><span>Catálogo e agendamento pelo seu link</span></li>
        <li><Emoji e="📅" /><span>App com agenda, clientes e faturamento</span></li>
        <li><Emoji e="🔔" /><span>Aviso no celular a cada agendamento</span></li>
        <li><Emoji e="⚡" /><span>Ativação na hora</span></li>
        <li><Emoji e="✅" /><span>Cancele quando quiser, sem fidelidade nem multa</span></li>
      </ul>
      <button
        type="button"
        className={`lp-btn lp-btn--primary lp-ss-btn-block${destaque ? ' lp-tier-cta-pulse' : ''}`}
        onClick={() => onCheckout('mensal')}
      >
        {onTrial ? 'ASSINAR AGORA' : 'ATIVAR MENSAL'}
      </button>
      {onTrial && <TrialButton onTrial={onTrial} />}
    </div>
  );
};

/** Anual, sempre em destaque. `sozinho`: selo neutro e sem o "Economize…",
 *  que compara com um Mensal que não está na tela. */
export const AnnualCard: React.FC<PlanosProps & { sozinho?: boolean }> = ({ onCheckout, onTrial, sozinho = false }) => {
  const [whole, cents] = brl(CAKTO_ANUAL_PRICE).split(',');
  return (
    <div className="lp-pricing-tier-card lp-pricing-tier-card--vip">
      <div className="lp-tier-badge lp-tier-badge--vip">{sozinho ? SOLO_BADGE : '⭐ MAIS VANTAJOSO'}</div>
      <h3 className="lp-tier-title">Anual no Pix</h3>
      <div className="lp-tier-price-box">
        <div className="lp-tier-price-main">
          <span className="lp-tier-currency">R$</span>
          <span className="lp-tier-val">{whole}</span>
          <span className="lp-tier-cents">,{cents}</span>
          <span className="lp-tier-period">/ano</span>
        </div>
        <div className="lp-tier-price-sub">= R$ {brl(ANNUAL_PER_MONTH)} por mês</div>
      </div>
      {!sozinho && <p className="lp-ss-savings">Economize R$ {brl(ANNUAL_SAVINGS)} no ano</p>}
      <ul className="lp-tier-bullets">
        {/* Ancoragem de preço (2026-12-22), par da do Mensal: compara com 1 aplicação. */}
        <li><Emoji e="💰" /><span><strong>Sai por menos que 1 aplicação de Volume Brasileiro</strong></span></li>
        <li><Emoji e="💸" /><span>Pague uma vez no Pix e ative na hora, sem mensalidade</span></li>
        <li><Emoji e="🔗" /><span>Catálogo e agendamento pelo seu link, por 12 meses</span></li>
        <li><Emoji e="📅" /><span>App com agenda, clientes e faturamento</span></li>
        <li><Emoji e="🔔" /><span>Aviso no celular a cada agendamento</span></li>
      </ul>
      <button type="button" className="lp-btn lp-btn--primary lp-ss-btn-block lp-tier-cta-pulse" onClick={() => onCheckout('anual')}>
        ATIVAR COM PIX
      </button>
      {onTrial && <TrialButton onTrial={onTrial} />}
    </div>
  );
};

/** Garantia de 30 dias (2026-12-21, análise do dia 1 da campanha): tira o
 *  risco de pagar antes de usar com cliente de verdade. 30 dias por conta da
 *  dona (a lei pede 7, CDC art. 49). Com dois planos fica entre os cartões
 *  (no computador, embaixo dos dois); com um só, logo abaixo dele. */
export const GuaranteeSeal: React.FC = () => (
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
);
