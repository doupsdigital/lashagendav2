'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Pointer } from 'lucide-react';
import { trackFunnel } from './funnel';

/** Teste de tema da página de venda (2026-12-22, pedido da dona): Rosé
 *  (padrão, a de sempre) × Luxury (paleta do tema Luxury do catálogo, a mais
 *  usada no StudioMenu). O tema mora no atributo `data-lp-theme` do <html>
 *  (cores em `styles/landing-luxury.css`), fica guardado no aparelho e pode
 *  vir pelo endereço (`?tema=luxury`). O `LANDING_THEME_SCRIPT` aplica antes
 *  da página aparecer, para não piscar rosa. */

export type LandingTheme = 'rose' | 'luxury';

const STORAGE_KEY = 'lp_theme';

export const LANDING_THEME_SCRIPT = `(function(){try{var q=new URLSearchParams(location.search).get('tema');var t=(q==='luxury'||q==='rose')?q:localStorage.getItem('${STORAGE_KEY}');if(q==='luxury'||q==='rose')localStorage.setItem('${STORAGE_KEY}',q);if(t==='luxury')document.documentElement.setAttribute('data-lp-theme','luxury');else document.documentElement.removeAttribute('data-lp-theme');}catch(e){}})();`;

/** Tema atual: o atributo do <html> (posto pelo script) ou, se ele já saiu
 *  (o React em modo de desenvolvimento monta e desmonta duas vezes), o que
 *  está guardado no aparelho. */
function readLandingTheme(): LandingTheme {
  if (document.documentElement.getAttribute('data-lp-theme') === 'luxury') return 'luxury';
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'luxury' ? 'luxury' : 'rose';
  } catch {
    return 'rose';
  }
}

/** Evento para a página acompanhar a troca (prévia e agendamento de exemplo
 *  no mesmo tema). */
export const LANDING_THEME_EVENT = 'lp-theme-change';

export function getLandingTheme(): LandingTheme {
  return document.documentElement.getAttribute('data-lp-theme') === 'luxury' ? 'luxury' : 'rose';
}

function applyLandingTheme(theme: LandingTheme) {
  if (theme === 'luxury') document.documentElement.setAttribute('data-lp-theme', 'luxury');
  else document.documentElement.removeAttribute('data-lp-theme');
  window.dispatchEvent(new CustomEvent<LandingTheme>(LANDING_THEME_EVENT, { detail: theme }));
}

const other = (t: LandingTheme): LandingTheme => (t === 'luxury' ? 'rose' : 'luxury');

/** Ícones do medalhão (desenhados aqui, sem imagem). */
const CrownIcon: React.FC = () => (
  <svg viewBox="0 0 32 32" aria-hidden="true">
    <defs>
      <linearGradient id="lpv2-crown-g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#f6e2b8" />
        <stop offset="0.5" stopColor="#dfa87a" />
        <stop offset="1" stopColor="#a8784f" />
      </linearGradient>
    </defs>
    <path
      d="M5 12.5 L10.2 18 L16 8.5 L21.8 18 L27 12.5 L25 23.5 H7 Z"
      fill="url(#lpv2-crown-g)"
      stroke="#8a6040"
      strokeWidth="0.6"
      strokeLinejoin="round"
    />
    <rect x="6.5" y="24.5" width="19" height="3.2" rx="1.2" fill="url(#lpv2-crown-g)" stroke="#8a6040" strokeWidth="0.6" />
    <circle cx="5" cy="12" r="2" fill="#f6e2b8" stroke="#8a6040" strokeWidth="0.6" />
    <circle cx="16" cy="7.6" r="2.2" fill="#f6e2b8" stroke="#8a6040" strokeWidth="0.6" />
    <circle cx="27" cy="12" r="2" fill="#f6e2b8" stroke="#8a6040" strokeWidth="0.6" />
    <circle cx="16" cy="19.5" r="1.7" fill="#fff6e6" opacity="0.9" />
    <circle cx="11" cy="21" r="1" fill="#fff6e6" opacity="0.7" />
    <circle cx="21" cy="21" r="1" fill="#fff6e6" opacity="0.7" />
  </svg>
);

const RoseIcon: React.FC = () => (
  <svg viewBox="0 0 32 32" aria-hidden="true">
    <defs>
      <linearGradient id="lpv2-rose-g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#f7a8bf" />
        <stop offset="0.55" stopColor="#d4537c" />
        <stop offset="1" stopColor="#9c2a50" />
      </linearGradient>
      <linearGradient id="lpv2-leaf-g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#8fcf8a" />
        <stop offset="1" stopColor="#3f8a4a" />
      </linearGradient>
    </defs>
    <path d="M16 21.5 V30" stroke="#3f8a4a" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M16 26.5 C12.5 25 9.5 26 8.5 28.5 C12 29 14.5 28.2 16 26.5 Z" fill="url(#lpv2-leaf-g)" />
    <path d="M16 24.5 C19 22.8 22 23.4 23.4 25.8 C20.2 26.6 17.6 26.2 16 24.5 Z" fill="url(#lpv2-leaf-g)" />
    <path
      d="M7.5 11.5 C7 18 10.5 22.5 16 22.5 C21.5 22.5 25 18 24.5 11.5 C22 13.5 19.5 13.2 16 10.5 C12.5 13.2 10 13.5 7.5 11.5 Z"
      fill="url(#lpv2-rose-g)"
      stroke="#8a2246"
      strokeWidth="0.5"
    />
    <path
      d="M9.5 11 C9 6.5 13 4 16 6.5 C19 4 23 6.5 22.5 11 C20 12.5 18 12 16 10 C14 12 12 12.5 9.5 11 Z"
      fill="#f08fab"
      stroke="#8a2246"
      strokeWidth="0.5"
    />
    <path
      d="M16 10 C13.6 8.4 12.6 10.8 13.8 12.4 C15 14 17.8 13.6 18.4 11.6 C18.9 9.9 17.2 9 16.2 9.9"
      fill="none"
      stroke="#8a2246"
      strokeWidth="0.9"
      strokeLinecap="round"
    />
    <path
      d="M10.5 15.5 C12 18.5 14 19.6 16 19.6 C18 19.6 20 18.5 21.5 15.5"
      fill="none"
      stroke="#8a2246"
      strokeWidth="0.6"
      opacity="0.6"
      strokeLinecap="round"
    />
  </svg>
);

const Face: React.FC<{ theme: LandingTheme; side: 'front' | 'back' }> = ({ theme, side }) => (
  <span className={`lpv2-medal-face lpv2-medal-face--${side} is-${theme}`}>
    <span className="lpv2-medal-coin">{theme === 'luxury' ? <CrownIcon /> : <RoseIcon />}</span>
    <span className="lpv2-medal-label">{theme === 'luxury' ? 'Luxury' : 'Rosé'}</span>
  </span>
);

/** Volta inteira da moeda. A face de trás (o tema novo) aparece a partir de
 *  90°; em 270° (de lado, invisível) ela passa a ser a da frente. */
const SPIN_MS = 900;

/** Medalhão sobre a fita diagonal do canto do topo (2026-12-22, no lugar da
 *  pílula): mostra o tema atual — coroa (Luxury) ou rosa (Rosé), com o nome
 *  embaixo — e, ao tocar, dá uma volta de 360° e vira o outro. */
export const LandingThemeToggle: React.FC = () => {
  const [theme, setTheme] = useState<LandingTheme>('rose');
  const [spinning, setSpinning] = useState(false);
  const swapTimer = useRef<number | null>(null);
  const endTimer = useRef<number | null>(null);

  useEffect(() => {
    const initial = readLandingTheme();
    applyLandingTheme(initial);
    setTheme(initial);
    return () => {
      if (swapTimer.current) window.clearTimeout(swapTimer.current);
      if (endTimer.current) window.clearTimeout(endTimer.current);
      // Sai da página sem deixar o <html> escuro.
      document.documentElement.removeAttribute('data-lp-theme');
    };
  }, []);

  const toggle = () => {
    if (spinning) return;
    const next = other(theme);
    applyLandingTheme(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // modo privado sem armazenamento — só não fica guardado
    }
    trackFunnel('landing_theme_switch', { to: next });

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setTheme(next);
      return;
    }
    setSpinning(true);
    swapTimer.current = window.setTimeout(() => setTheme(next), SPIN_MS * 0.75);
    endTimer.current = window.setTimeout(() => setSpinning(false), SPIN_MS);
  };

  return (
    <>
      {/* Dica 'Clique' com a mãozinha: fica sempre; some durante o giro e
          volta (a `key` refaz a entrada) já na cor do tema novo. */}
      {!spinning && (
        <span key={theme} className={`lpv2-medal-hint is-${theme}`} aria-hidden="true">
          <span className="lpv2-medal-hint-text">Clique</span>
          <Pointer className="lpv2-medal-hint-hand" strokeWidth={1.8} />
        </span>
      )}
      <button
        type="button"
        className="lpv2-medal"
        onClick={toggle}
        aria-label={theme === 'luxury' ? 'Página em Luxury. Tocar para ver em Rosé' : 'Página em Rosé. Tocar para ver em Luxury'}
      >
        <span className={`lpv2-medal-flip${spinning ? ' is-spinning' : ''}`}>
          <Face theme={theme} side="front" />
          <Face theme={other(theme)} side="back" />
        </span>
      </button>
    </>
  );
};
