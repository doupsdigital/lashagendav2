'use client';

import React, { useEffect, useRef } from 'react';
import { LashPhoto } from './LashPhoto';

/** "PDF riscado → catálogo" do topo (2026-12-15, só em `/lash-nova`).
 *
 *  Cartão de duas faces em loop: a tabela de preços (com véu cinza) é riscada
 *  por um X vermelho, o cartão gira e mostra o mockup do catálogo com o
 *  brilho; 4 s depois gira de novo (sempre para o mesmo lado, 360°) e a
 *  tabela volta limpa para ser riscada outra vez.
 *
 *  O X são duas pinceladas em imagem (`public/landing/x-pincel-*.webp`),
 *  reveladas por uma janela que desliza só com `transform` (o mais leve e
 *  confiável no celular; a versão em SVG com máscara + clip-path bugava).
 *  Tudo é CSS (`landing-v2.css`, bloco 2): uma linha do tempo só, de 8,5 s,
 *  para o giro, o X e o brilho nunca saírem de sincronia. O JS daqui só
 *  pausa a animação quando o topo sai da tela (sem JS ela roda sempre).
 *  Atrás do cartão, a foto dos cílios (`LashPhoto`) em loop, com a linha
 *  dos cílios no vão entre o texto e o cartão; ao rolar ela desce devagar e
 *  se apaga.
 *  Com "reduzir movimento" o cartão some e entra a imagem parada de hoje
 *  (`fallbackSrc`), que só é baixada nesse caso (truque do `<picture>`). */

const TABLE_SRC = '/landing/tabela-lash.webp';
const MOCKUP_SRC = '/mockup_lash_bom.webp';
const BRUSH_LEGS = ['/landing/x-pincel-1.webp', '/landing/x-pincel-2.webp'];
/** GIF transparente de 1px: para quem NÃO pediu menos movimento, o
 *  `<picture>` escolhe isto e a imagem parada nem é baixada. */
/** Tela do catálogo em Luxury desenhada em código por cima da tela rosa do
 *  mockup (teste Rosé × Luxury, 2026-12-22). A moldura do celular continua
 *  a da imagem; no Rosé esta tela fica escondida (CSS em landing-luxury.css). */
const LUX_TILES = [
  { name: 'Volume Brasileiro', photo: 'volume-brasileiro', price: 150 },
  { name: 'Clássico Fio a Fio', photo: 'classico-fio-a-fio', price: 120 },
  { name: 'Volume Egípcio', photo: 'volume-egipcio', price: 180 },
  { name: 'Volume Híbrido', photo: 'volume-hibrido', price: 160 },
];

function LuxuryCatalogScreen() {
  return (
    <div className="lpv2-hm" aria-hidden="true">
      <div className="lpv2-hm-in">
        <span className="lpv2-hm-notch" />
        <div className="lpv2-hm-top">
          <span className="lpv2-hm-pill lpv2-hm-pill--on">Mosaico</span>
          <span className="lpv2-hm-etq">
            Catálogo de
            <br />
            Procedimentos
          </span>
          <span className="lpv2-hm-pill">Clássico</span>
        </div>
        <p className="lpv2-hm-title">
          Escolha o seu <em>estilo</em>
        </p>
        <p className="lpv2-hm-sub">Toque nos Cards para ver detalhes, tempo e valores.</p>
        <div className="lpv2-hm-chips">
          <span className="lpv2-hm-chip lpv2-hm-chip--on">Todos (10)</span>
          <span className="lpv2-hm-chip">Extensão de Cílios (6)</span>
          <span className="lpv2-hm-chip">Sobrancelhas</span>
        </div>
        <span className="lpv2-hm-count">Mostrando 10 procedimentos</span>
        <div className="lpv2-hm-grid">
          {LUX_TILES.map((tile) => (
            <div key={tile.name} className="lpv2-hm-tile">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/landing/mural/${tile.photo}.webp`} alt="" loading="lazy" decoding="async" />
              <span className="lpv2-hm-scrim" />
              <span className="lpv2-hm-tile-body">
                <span className="lpv2-hm-cat">Extensão de Cílios</span>
                <b>{tile.name}</b>
                <span className="lpv2-hm-meta">
                  <em>R$ {tile.price}</em>
                  <small>1h30</small>
                </span>
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';

interface HeroFlipCardProps {
  alt: string;
  fallbackSrc: string;
}

export function HeroFlipCard({ alt, fallbackSrc }: HeroFlipCardProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const lidRef = useRef<HTMLDivElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) el.removeAttribute('data-paused');
      else el.setAttribute('data-paused', '');
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // A foto dos cílios desce devagar e se apaga conforme o topo sai da tela
  // (do topo da seção no topo da tela até o fim dela no topo da tela). O
  // listener de rolagem só existe enquanto a seção está perto da tela, e
  // escreve no máximo uma vez por quadro.
  useEffect(() => {
    const lid = lidRef.current;
    const section = lid?.closest('section');
    if (!lid || !section || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const { top, height } = section.getBoundingClientRect();
      const progress = Math.min(1, Math.max(0, -top / height));
      lid.style.transform = `translate(-50%, ${(progress * 22).toFixed(2)}%)`;
      lid.style.opacity = (1 - 0.75 * progress).toFixed(3);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          window.addEventListener('scroll', onScroll, { passive: true });
          update();
        } else {
          window.removeEventListener('scroll', onScroll);
        }
      },
      { rootMargin: '25% 0px' }
    );
    observer.observe(section);
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  // Cartão inclinando com o mouse (desktop), adaptado do `quickTo` da versão
  // experimental: mesmos ângulos (até ±7° de lado, ±5° de frente) e o mesmo
  // "atraso macio", feito aqui com uma aproximação por quadro (sem GSAP) que
  // para sozinha quando o cartão chega na posição. Só em aparelho com mouse.
  useEffect(() => {
    const tilt = tiltRef.current;
    const section = tilt?.closest('section');
    if (!tilt || !section) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) return;
    const target = { x: 0, y: 0 };
    const now = { x: 0, y: 0 };
    let frame = 0;
    const step = () => {
      now.x += (target.x - now.x) * 0.08;
      now.y += (target.y - now.y) * 0.08;
      const settled = Math.abs(target.x - now.x) < 0.01 && Math.abs(target.y - now.y) < 0.01;
      if (settled) {
        now.x = target.x;
        now.y = target.y;
      }
      tilt.style.transform = `rotateX(${now.x.toFixed(2)}deg) rotateY(${now.y.toFixed(2)}deg)`;
      frame = settled ? 0 : requestAnimationFrame(step);
    };
    const go = () => {
      if (!frame) frame = requestAnimationFrame(step);
    };
    const onMove = (event: PointerEvent) => {
      target.y = (event.clientX / window.innerWidth - 0.5) * 14;
      target.x = (0.5 - event.clientY / window.innerHeight) * 10;
      go();
    };
    const onLeave = () => {
      target.x = 0;
      target.y = 0;
      go();
    };
    section.addEventListener('pointermove', onMove);
    section.addEventListener('pointerleave', onLeave);
    return () => {
      section.removeEventListener('pointermove', onMove);
      section.removeEventListener('pointerleave', onLeave);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div className="lpv2-flip-wrap">
      <div ref={rootRef} className="lpv2-flip" role="img" aria-label={alt}>
        <LashPhoto ref={lidRef} className="lpv2-lphoto--hero" priority="low" />
        <div ref={tiltRef} className="lpv2-tilt">
          <div className="lpv2-flip-card">
            <div className="lpv2-flip-face lpv2-flip-front">
              <img src={TABLE_SRC} alt="" width={720} height={991} fetchPriority="high" />
              {BRUSH_LEGS.map((src, i) => (
                <div key={src} className={`lpv2-brush lpv2-brush--${i + 1}`} aria-hidden="true">
                  <div className="lpv2-brush-win">
                    <img src={src} alt="" width={1106} height={112} />
                  </div>
                </div>
              ))}
            </div>
            <div className="lpv2-flip-face lpv2-flip-back">
              <div className="lpv2-flip-mockup">
                <img src={MOCKUP_SRC} alt="" width={1024} height={1536} decoding="async" />
                <LuxuryCatalogScreen />
                <span className="lpv2-flip-shine" aria-hidden="true" />
              </div>
            </div>
          </div>
        </div>
      </div>
      <picture className="lpv2-flip-still">
        <source media="(prefers-reduced-motion: no-preference)" srcSet={BLANK} />
        <img src={fallbackSrc} alt={alt} className="lp-hero-pain-image" />
      </picture>
    </div>
  );
}
