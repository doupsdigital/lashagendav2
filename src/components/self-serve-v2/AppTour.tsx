'use client';

import React, { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import dynamic from 'next/dynamic';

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
  { t: 'Quanto você faturou', short: 'Faturamento', d: 'Hoje, no mês e em qualquer período.', ms: 8000 },
  { t: 'Folgas e férias num toque', short: 'Folgas', d: 'Tranque um horário ou dias inteiros, e ninguém agenda ali.', ms: 8500 },
];
const COUNT = TABS.length;

/** Tela de design do app (um celular de verdade) e a moldura em volta. */
const DESIGN_W = 390;
const DESIGN_H = 844;
const BEZEL = 12;

/** Título com destaque: as palavras sobem uma a uma, por trás de uma
 *  "janela", quando ele entra na tela; depois uma faixa rosa passa por
 *  baixo de "app só seu". Só uma vez. Sem JS (ou com "reduzir movimento")
 *  fica tudo visível: o atributo `data-motion`, posto pelo script, é a
 *  única coisa que esconde. */
function TourTitle() {
  const ref = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !window.matchMedia('(prefers-reduced-motion: no-preference)').matches) return;
    el.setAttribute('data-motion', '');
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        el.setAttribute('data-on', '');
        observer.disconnect();
      },
      { threshold: 0.5 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  let i = 0;
  const words = (text: string) =>
    text.split(' ').map((word) => (
      <React.Fragment key={`${word}-${i}`}>
        <span className="lpv2-w" style={{ '--i': i++ } as React.CSSProperties}>
          <span>{word}</span>
        </span>{' '}
      </React.Fragment>
    ));

  return (
    <h2 ref={ref} className="lp-section-title lpv2-tour-title">
      {words('Sua agenda e suas clientes,')}
      <br />
      {words('num')}
      <span className="lpv2-tour-hl" style={{ '--i': i + 3 } as React.CSSProperties}>
        {words('app só seu.')}
      </span>
    </h2>
  );
}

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
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setVisible(entry.isIntersecting);
        if (entry.isIntersecting && !decided.current) {
          decided.current = true;
          setPlaying(window.matchMedia('(prefers-reduced-motion: no-preference)').matches);
        }
      },
      { threshold: 0.3 }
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
          <TourTitle />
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
            <div className="lp-mockup-modal-notch" />
            <div className="lp-mockup-modal-screen lpv2-tour-screen" aria-hidden="true">
              <div className="lpv2-screens" data-paused={!visible || undefined} style={{ width: DESIGN_W, height: DESIGN_H, transform: `scale(${scale})` }}>
                {near && <AppScreens active={active} />}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
