'use client';

import React, { useEffect, useRef, useState } from 'react';
import type { FunnelPreview } from './funnel';
import { TRIAL_DAYS } from '@/lib/trial-rules';

interface PreviewRevealModalProps {
  preview: FunnelPreview | null;
  isOpen: boolean;
  onClose: () => void;
  onActivate: () => void;
  /** Teste grátis ligado: o botão principal abre o cadastro do teste e
   *  "assinar agora" vira um link menor, que leva à oferta. */
  onTrial?: () => void;
  /** Avisa quando o menu dela terminou de carregar no iframe (a animação de
   *  criação espera isso antes do último ✓). */
  onLoaded?: () => void;
  /** Muda quando o tema da prévia foi trocado (Rosé × Luxury): recarrega. */
  frameKey?: number;
}

const DESIGN_W = 390;
const DESIGN_H = 844;
const BEZEL = 12;
const FRAME_W = DESIGN_W + BEZEL * 2;
const FRAME_H = DESIGN_H + BEZEL * 2;
const MAX_SCALE = 400 / FRAME_W;
/** Margens do overlay em volta do celular: em cima só um respiro, embaixo o
 *  espaço do botão "Publicar meu catálogo". O tamanho do celular é
 *  calculado a partir delas — a moldura mantém SEMPRE a proporção de um
 *  celular de verdade (390×844 + bezel) e nunca é achatada. */
/** O "X" NÃO fica acima da moldura aqui (fica na lateral, ver
 *  `.lp-ss-reveal .lp-mockup-modal-close`): acima dela, com só 18px de
 *  margem, ele era cortado pela barra de endereço do Chrome no Android
 *  (achado real, 2026-11-18). */
const PAD_TOP = 18;
const PAD_SIDE = 14;
/** Com o teste grátis há uma linha a mais por baixo do botão (aviso + link
 *  "Prefiro assinar agora"). */
const PAD_BOTTOM = 92;
const PAD_BOTTOM_TRIAL = 118;

/** Revelação da prévia em tela cheia (página `/lash`, 2026-11-17). Mesma
 *  moldura de celular do `MockupModal` (mesmas classes CSS), mas com o
 *  catálogo DELA (`/c/<slug>?embed=1`) e, por baixo do celular, só o botão
 *  "Publicar meu catálogo" (link/contagem por cima foram tirados a pedido
 *  da dona: tomavam altura e deixavam o celular "quadrado"). Componente à parte de
 *  propósito, pra não mexer no modal da página `/` que está no ar.
 *
 *  Fica montado assim que existe uma prévia (o iframe carrega por trás da
 *  animação de criação), igual o `MockupModal` faz com a vitrine. */
export const PreviewRevealModal: React.FC<PreviewRevealModalProps> = ({ preview, isOpen, onClose, onActivate, onTrial, onLoaded, frameKey = 0 }) => {
  const overlayRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.8);
  const padBottom = onTrial ? PAD_BOTTOM_TRIAL : PAD_BOTTOM;

  useEffect(() => {
    const el = overlayRef.current;
    if (!el) return;
    function updateScale() {
      if (!el) return;
      const availW = el.clientWidth - PAD_SIDE * 2;
      const availH = el.clientHeight - PAD_TOP - padBottom;
      if (availW <= 0 || availH <= 0) return;
      setScale(Math.min(availW / FRAME_W, availH / FRAME_H, MAX_SCALE));
    }
    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, [padBottom]);

  useEffect(() => {
    if (!isOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  if (!preview) return null;

  return (
    <div
      ref={overlayRef}
      className={`lp-mockup-modal-overlay lp-ss-reveal${isOpen ? ' is-open' : ''}`}
      style={{ padding: `${PAD_TOP}px ${PAD_SIDE}px ${padBottom}px` }}
      onClick={onClose}
      aria-hidden={!isOpen}
      role="dialog"
      aria-modal="true"
      aria-label="Prévia do seu catálogo"
    >
      <div
        className="lp-mockup-modal-phone"
        style={{ width: FRAME_W * scale, height: FRAME_H * scale, padding: BEZEL * scale, flexShrink: 0 }}
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="lp-mockup-modal-close" onClick={onClose} aria-label="Fechar">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
        <div className="lp-mockup-modal-notch" />
        <div className="lp-mockup-modal-screen">
          <div className="lp-mockup-modal-scaler" style={{ transform: `scale(${scale})` }}>
            <iframe
              key={`${preview.slug}-${frameKey}`}
              src={`/c/${preview.slug}?embed=1`}
              title={`Prévia do catálogo de ${preview.name}`}
              onLoad={onLoaded}
            />
          </div>
        </div>
      </div>

      <div className="lp-ss-reveal-bottom" onClick={(e) => e.stopPropagation()}>
        {/* Com o teste grátis (2026-12-28, funil do PostHog): de 28 que tocavam
            em "Publicar meu catálogo", só 8 abriam o teste — o botão levava à
            oferta, com "Assinar agora" em destaque e o teste por baixo. Agora o
            teste abre daqui, no auge da vontade; assinar fica como link. */}
        <button
          type="button"
          className="lp-btn lp-btn--primary lp-ss-reveal-cta lp-tier-cta-pulse"
          onClick={onTrial ?? onActivate}
        >
          {onTrial ? `Publicar grátis por ${TRIAL_DAYS} dias` : 'Publicar meu catálogo'}
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12h14m-7-7 7 7-7 7" />
          </svg>
        </button>
        {onTrial && (
          <p className="lp-ss-reveal-sub">
            Sem cartão e sem cobrança automática ·{' '}
            <button type="button" className="lp-ss-reveal-sub-link" onClick={onActivate}>
              Prefiro assinar agora
            </button>
          </p>
        )}
      </div>
    </div>
  );
};
