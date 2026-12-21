'use client';

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { RevealTitle } from './RevealTitle';
import { TechniqueBooking } from './TechniqueBooking';
import { trackFunnel } from './funnel';
import type { ProcedureItem } from '@/types/catalog';

/** "Cada técnica com foto, preço e duração" (2026-12-15, só em `/lash-nova`)
 *  — adaptado de `Techniques.tsx` + `useExpandableGallery.ts` da versão
 *  experimental, SEM GSAP.
 *
 *  Uma fileira de cartões em anel: um aberto (com nome, descrição, preço e
 *  duração) e os vizinhos estreitos, com o nome na vertical. Abre o
 *  seguinte sozinho a cada 3,5 s; a barrinha no pé do cartão aberto é o
 *  relógio (o `animationend` dela passa para o próximo), como nas abas do
 *  app. Pausa fora da tela. Tocar num vizinho (ou deslizar o dedo, ou as
 *  setas do teclado) abre ele e para a troca automática.
 *
 *  Desde 2026-12-21 (pedido da dona) a seção é o "teste como cliente": o
 *  cartão aberto tem um botão "Agendar" e tocar nele abre o agendamento do
 *  catálogo de verdade (`TechniqueBooking` → `FakeBookingModal`), só de
 *  exemplo. Substituiu a seção "Agora é a sua vez" (`BookingDemo`).
 *
 *  Como anda sem GSAP: todo cartão tem a largura do aberto; o que muda é
 *  só `transform` (posição) e `clip-path` (quanto aparece, cortado no
 *  meio). Nada de largura animada, então o navegador não recalcula layout
 *  a cada quadro. As contas de posição são as da referência.
 *
 *  Sem JS (ou antes de medir), os cartões ficam numa fileira que rola para
 *  o lado, todos abertos. Com "reduzir movimento", não troca sozinho e
 *  troca sem transição. */

const SERVICES = [
  { name: 'Clássico Fio a Fio', photo: 'classico-fio-a-fio', price: 120, time: '1h30', minutes: 90, body: 'Um fio para cada cílio natural. Efeito de rímel, leve e discreto.' },
  { name: 'Volume Brasileiro', photo: 'volume-brasileiro', price: 150, time: '1h30', minutes: 90, body: 'Fios em Y que preenchem as falhas com leveza.' },
  { name: 'Volume Russo', photo: 'volume-russo', price: 190, time: '2h', minutes: 120, body: 'Fans montados à mão, de 3 a 6 fios. Denso, macio e sofisticado.' },
  { name: 'Volume Egípcio', photo: 'volume-egipcio', price: 180, time: '1h30', minutes: 90, body: 'Fios em W para um olhar marcante, do canto ao centro.' },
  { name: 'Volume Híbrido', photo: 'volume-hibrido', price: 160, time: '1h30', minutes: 90, body: 'Fio a fio com volume, no mesmo olhar.' },
  { name: 'Mega Volume', photo: 'mega-volume', price: 220, time: '2h30', minutes: 150, body: 'O máximo de densidade, com fios ultrafinos.' },
  { name: 'Lash Lifting', photo: 'lash-lifting', price: 120, time: '1h', minutes: 60, body: 'Curvatura nos próprios cílios, sem extensão.' },
  { name: 'Design com Henna', photo: 'sobrancelha-henna', price: 60, time: '40min', minutes: 40, body: 'Sobrancelha desenhada e preenchida no mesmo horário.' },
];
const COUNT = SERVICES.length;

/** A técnica no formato do catálogo, para o agendamento de exemplo. */
function toProcedure(i: number): ProcedureItem {
  const s = SERVICES[i];
  return {
    id: `demo-${s.photo}`,
    title: s.name,
    description: s.body,
    price: s.price,
    duration_minutes: s.minutes,
    image_url: `/landing/mural/${s.photo}.webp`,
  };
}
const START = 2;

// Quantos cartões de cada lado do aberto, e a largura do aberto (da referência).
const MODES = [
  { query: '(min-width: 961px)', side: 2, ratio: 0.52 },
  { query: '(min-width: 621px)', side: 1, ratio: 0.68 },
  { query: 'all', side: 1, ratio: 0.74 },
];

const wrap = (i: number) => ((i % COUNT) + COUNT) % COUNT;
/** Menor distância com sinal no anel: 0 é o aberto, 1 o seguinte. */
const offsetFrom = (i: number, center: number) => wrap(i - center + Math.floor(COUNT / 2)) - Math.floor(COUNT / 2);

interface Geometry {
  width: number;
  open: number;
  closed: number;
  gap: number;
  side: number;
}

export function Techniques() {
  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(START);
  const [geo, setGeo] = useState<Geometry | null>(null);
  const previous = useRef(START);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const [auto, setAuto] = useState(false);
  const [visible, setVisible] = useState(false);
  const [booking, setBooking] = useState<number | null>(null);

  // Troca sozinha só se ela não pediu menos movimento; pausa fora da tela.
  useEffect(() => {
    setAuto(window.matchMedia('(prefers-reduced-motion: no-preference)').matches);
    const el = trackRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.35 });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Mede a fileira (e de novo quando ela muda de largura).
  useLayoutEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const measure = () => {
      const width = el.clientWidth;
      if (!width) return;
      const mode = MODES.find(({ query }) => window.matchMedia(query).matches) ?? MODES[2];
      const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
      const open = width * mode.ratio;
      const closed = (width - open - 2 * mode.side * gap) / (2 * mode.side);
      setGeo((g) => (g && g.width === width && g.side === mode.side ? g : { width, open, closed, gap, side: mode.side }));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    previous.current = active;
  }, [active]);

  const select = (index: number) => {
    const next = wrap(index);
    if (!geo || Math.abs(offsetFrom(next, active)) > geo.side) return;
    setActive(next);
  };

  /** Escolha dela (toque, deslize, teclado): para a troca automática. */
  const choose = (index: number) => {
    setAuto(false);
    select(index);
  };

  const openBooking = (index: number) => {
    setAuto(false);
    setBooking(index);
    trackFunnel('demo_booking_open', { service: SERVICES[index].name });
  };
  const closeBooking = useCallback(() => setBooking(null), []);

  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = wrap(active + step);
    choose(next);
    trackRef.current?.querySelectorAll('button')[next]?.focus({ preventScroll: true });
  };

  // Deslizar o dedo para o lado também troca (o rolar da página continua).
  const onPointerDown = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') swipe.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e: PointerEvent) => {
    const start = swipe.current;
    swipe.current = null;
    if (!start) return;
    const dx = e.clientX - start.x;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - start.y)) choose(active + (dx < 0 ? 1 : -1));
  };

  /** Posição e recorte de um cartão. Todo cartão tem a largura do aberto;
   *  o recorte (centrado) deixa ver só `w`, começando em `x`. */
  const place = (i: number): React.CSSProperties => {
    if (!geo) return {};
    const { width, open, closed, gap } = geo;
    const offset = offsetFrom(i, active);
    const left = (width - open) / 2;
    const x = offset <= 0 ? left + offset * (closed + gap) : left + open + gap + (offset - 1) * (closed + gap);
    const w = offset === 0 ? open : closed;
    const cut = (open - w) / 2;
    // O que dá a volta no anel (de uma ponta escondida para a outra) pula sem transição.
    const jump = Math.abs(offsetFrom(i, previous.current) - offset) > geo.side + 1;
    return {
      width: open,
      transform: `translate3d(${x - cut}px, 0, 0)`,
      clipPath: `inset(0px ${cut}px round 24px)`,
      transition: jump ? 'none' : undefined,
    };
  };

  return (
    <section className="lpv2-tech">
      <div className="lp-container">
        <div className="lpv2-tech-head">
          <RevealTitle
            className="lpv2-tech-title"
            parts={[{ text: 'Veja o que a sua', br: true }, { text: 'cliente vê.', hl: 'color' }]}
          />
          <p>Toque em uma técnica e agende como se fosse ela.</p>
        </div>
        <div
          ref={trackRef}
          role="group"
          aria-label="Exemplo de serviços no catálogo"
          className="lpv2-track"
          data-motion={geo ? '' : undefined}
          onKeyDown={onKeyDown}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={() => (swipe.current = null)}
        >
          {SERVICES.map((service, i) => {
            const on = i === active;
            return (
              <article key={service.name} style={place(i)} data-on={on || undefined}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/landing/mural/${service.photo}.webp`} alt="" loading="lazy" decoding="async" />
                <span className="lpv2-track-label" aria-hidden="true">
                  <span>{service.name}</span>
                </span>
                <div className="lpv2-track-content">
                  <h3>{service.name}</h3>
                  <p>{service.body}</p>
                  <p className="lpv2-track-price">
                    R$ {service.price}
                    <span>{service.time}</span>
                  </p>
                  <span className="lpv2-track-cta" aria-hidden="true">
                    Agendar
                  </span>
                </div>
                {/* A barrinha é também o relógio: o que parece parado está parado. */}
                {on && auto && geo && (
                  <span className="lpv2-track-rail" aria-hidden="true">
                    <i
                      key={active}
                      style={{ animationPlayState: visible ? 'running' : 'paused' }}
                      onAnimationEnd={() => select(active + 1)}
                    />
                  </span>
                )}
                {/* No aberto, o toque abre o agendamento; nos vizinhos, traz para o centro. */}
                <button
                  type="button"
                  aria-label={on ? `Agendar ${service.name}` : service.name}
                  aria-haspopup={on ? 'dialog' : undefined}
                  tabIndex={on ? 0 : -1}
                  onClick={() => (on ? openBooking(i) : choose(i))}
                />
              </article>
            );
          })}
        </div>
        <p role="status" className="sr-only">{`${SERVICES[active].name}, ${active + 1} de ${COUNT}`}</p>
      </div>
      {booking !== null && <TechniqueBooking service={toProcedure(booking)} onClose={closeBooking} />}
    </section>
  );
}
