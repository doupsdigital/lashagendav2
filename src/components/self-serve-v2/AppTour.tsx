'use client';

import React, { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import dynamic from 'next/dynamic';
import { RevealTitle } from './RevealTitle';

/** "Sua agenda e suas clientes, num app só seu" (2026-12-15, só em
 *  `/lash-nova`) — adaptado de `AppTour.tsx` da versão experimental, com os
 *  textos da F15.1 e as TELAS REAIS do app (`AppScreens`).
 *
 *  - As abas trocam sozinhas a cada 4,5 s; as que têm cena ficam o tempo
 *    dela (Agenda 10,5 s, Faturamento 8 s, Clientes e Folgas 8,5 s) (a barra rosa da aba é o próprio relógio: o
 *    `animationend` dela passa para a próxima). Pausa fora da
 *    tela; para de vez quando ela escolhe uma aba.
 *  - No celular, as abas viram botões em linha acima do aparelho e o
 *    aparelho é dimensionado pela altura da tela (não fica cortado).
 *  - O código das telas do app só é baixado quando a seção chega perto.
 *  Com "reduzir movimento", não troca sozinho. */

const AppScreens = dynamic(() => import('./AppScreens').then((m) => m.AppScreens), { ssr: false });

const TABS = [
  { t: 'Agenda do dia', short: 'Agenda', d: 'Com um aviso no celular a cada novo agendamento.', ms: 10500 },
  { t: 'Histórico de cada cliente', short: 'Clientes', d: 'Quando veio, o que fez e quanto pagou.', ms: 8500 },
  { t: 'Quanto você faturou', short: 'Faturamento', d: 'O total do mês, sem fazer conta.', ms: 8000 },
  { t: 'Folgas e férias num toque', short: 'Folgas', d: 'Tranque horários ou dias inteiros num toque.', ms: 8500 },
];
const COUNT = TABS.length;

/** Tela de design do app (um celular de verdade) e a moldura em volta. */
const DESIGN_W = 390;
const DESIGN_H = 844;
const BEZEL = 6;
/** Quanto do aparelho precisa estar na tela para a cena rodar. O CSS já
 *  dimensiona o aparelho para caber inteiro na altura da tela. */
const SEEN_RATIO = 0.85;

export function AppTour() {
  const rootRef = useRef<HTMLElement>(null);
  const phoneRef = useRef<HTMLDivElement>(null);
  const tabsRef = useRef<(HTMLButtonElement | null)[]>([]);
  const decided = useRef(false);
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [visible, setVisible] = useState(false);
  const [near, setNear] = useState(false);
  const [scale, setScale] = useState(0.7);

  // Começa a trocar na primeira vez que aparece (se ela não pediu menos movimento).
  // Conta o APARELHO, não a seção: com a seção, a cena da Agenda (10 s)
  // rodava enquanto só o título e as abas apareciam, e acabava antes de o
  // celular entrar na tela (bug de 2026-12-15). Com metade do aparelho a
  // cena ainda começava enquanto ela olhava o simulador logo acima; desde
  // 2026-12-21 (pedido da dona) só roda com o aparelho quase todo na tela
  // (85%), e pausa de novo se ele sair desse ponto.
  useEffect(() => {
    const el = phoneRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        const seen = entry.isIntersecting && entry.intersectionRatio >= SEEN_RATIO;
        setVisible(seen);
        if (seen && !decided.current) {
          decided.current = true;
          setPlaying(window.matchMedia('(prefers-reduced-motion: no-preference)').matches);
        }
      },
      { threshold: [0, 0.25, 0.5, 0.75, SEEN_RATIO, 1] }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Baixa as telas do app só quando a seção está chegando.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        setNear(true);
      },
      { rootMargin: '150% 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // A largura do aparelho vem do CSS; a tela de design é encolhida para caber.
  useEffect(() => {
    const el = phoneRef.current;
    if (!el) return;
    const measure = () => setScale((el.clientWidth - BEZEL * 2) / DESIGN_W);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const choose = (index: number) => {
    decided.current = true;
    setPlaying(false);
    setActive(index);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const next = {
      ArrowDown: (active + 1) % COUNT,
      ArrowRight: (active + 1) % COUNT,
      ArrowUp: (active + COUNT - 1) % COUNT,
      ArrowLeft: (active + COUNT - 1) % COUNT,
      Home: 0,
      End: COUNT - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    choose(next);
    tabsRef.current[next]?.focus();
  };

  return (
    <section ref={rootRef} className="lpv2-tour">
      <div className="lp-container lpv2-tour-grid">
        <div className="lpv2-tour-copy">
          <RevealTitle
            className="lpv2-tour-title"
            parts={[{ text: 'Do outro lado,', br: true }, { text: 'o seu App.', hl: 'mark' }]}
          />
          <p className="lpv2-tour-sub">Tudo que ela agenda cai aqui. Veja por dentro.</p>
          <div role="tablist" aria-label="O que tem no app" className="lpv2-tabs" onKeyDown={onKeyDown}>
            {TABS.map((tab, i) => (
              <button
                key={tab.t}
                ref={(el) => {
                  tabsRef.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`lpv2-tab-${i}`}
                aria-selected={i === active}
                aria-controls="lpv2-tour-panel"
                tabIndex={i === active ? 0 : -1}
                onClick={() => choose(i)}
              >
                <strong>
                  <span className="lpv2-tab-long">{tab.t}</span>
                  <span className="lpv2-tab-short">{tab.short}</span>
                </strong>
                <span className="lpv2-tab-body">{tab.d}</span>
                {/* A barra é também o relógio: o que parece pausado está pausado. */}
                {i === active && playing && (
                  <i
                    style={{
                      animationDuration: `${'ms' in tab ? tab.ms : 4500}ms`,
                      animationPlayState: visible ? 'running' : 'paused',
                    }}
                    onAnimationEnd={() => setActive((active + 1) % COUNT)}
                  />
                )}
              </button>
            ))}
          </div>
          <p className="lpv2-tab-now" aria-hidden="true">
            {TABS[active].d}
          </p>
        </div>

        <div className="lpv2-tour-phone" role="tabpanel" id="lpv2-tour-panel" aria-labelledby={`lpv2-tab-${active}`}>
          <div ref={phoneRef} className="lp-mockup-modal-phone lpv2-tour-frame" style={{ padding: BEZEL }}>
            <div className="lp-mockup-modal-screen lpv2-tour-screen" aria-hidden="true">
              <div className="lpv2-screens" data-paused={!visible || undefined} style={{ width: DESIGN_W, height: DESIGN_H, transform: `scale(${scale})` }}>
                {near && <AppScreens active={active} />}
                <StatusBar />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Barra de status do iPhone: hora à esquerda, ilha no centro, sinal e
 *  bateria à direita. Fica por cima das telas, em pixels de design. */
export function StatusBar() {
  return (
    <div className="lpv2-statusbar">
      <span className="lpv2-sb-time">9:41</span>
      <span className="lpv2-sb-island" />
      <span className="lpv2-sb-icons">
        <svg width="18" height="12" viewBox="0 0 18 12" fill="currentColor">
          <rect x="0" y="8" width="3" height="4" rx="1" />
          <rect x="5" y="5.5" width="3" height="6.5" rx="1" />
          <rect x="10" y="3" width="3" height="9" rx="1" />
          <rect x="15" y="0" width="3" height="12" rx="1" />
        </svg>
        <svg width="16" height="12" viewBox="0 0 16 12" fill="currentColor">
          <path d="M8 2.6c2.3 0 4.4.9 6 2.4l1.3-1.4A10.6 10.6 0 0 0 8 .7 10.6 10.6 0 0 0 .7 3.6L2 5c1.6-1.5 3.7-2.4 6-2.4Zm0 3.8c1.3 0 2.4.5 3.3 1.3l1.3-1.4A6.6 6.6 0 0 0 8 4.5c-1.8 0-3.4.7-4.6 1.8l1.3 1.4C5.6 6.9 6.7 6.4 8 6.4Zm0 3.8L10.1 8a3 3 0 0 0-4.2 0L8 10.2Z" />
        </svg>
        <span className="lpv2-sb-battery"><i /></span>
      </span>
    </div>
  );
}
