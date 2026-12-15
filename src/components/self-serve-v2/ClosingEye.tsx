'use client';

import React, { useEffect, useRef } from 'react';

/** Fechamento com o olho que abre (2026-12-15, só em `/lash-nova`) —
 *  adaptado de `Closing.tsx` da versão experimental, SEM GSAP.
 *
 *  A foto é recortada por um `clipPath` em forma de olho. Enquanto a seção
 *  sobe (topo dela de 75% a 5% da tela), o contorno vai de fechado (uma
 *  linha) a aberto, e a foto sai de um zoom de 1,35. Acompanha a rolagem
 *  nos dois sentidos, com um pequeno "atraso" suave (como o `scrub: 0.8` da
 *  referência). As contas: o caminho fechado e o aberto têm os mesmos
 *  comandos, então cada número é interpolado.
 *
 *  Sem JS ou com "reduzir movimento", o olho fica aberto. */

const CLOSED = [0, 0.5, 0.25, 0.52, 0.75, 0.52, 1, 0.5, 0.75, 0.54, 0.25, 0.54, 0, 0.5];
const OPEN = [0, 0.5, 0.25, -0.12, 0.75, -0.12, 1, 0.5, 0.75, 1.12, 0.25, 1.12, 0, 0.5];

function eyePath(t: number): string {
  const n = CLOSED.map((c, i) => +(c + (OPEN[i] - c) * t).toFixed(4));
  return `M${n[0]} ${n[1]}C${n[2]} ${n[3]} ${n[4]} ${n[5]} ${n[6]} ${n[7]}C${n[8]} ${n[9]} ${n[10]} ${n[11]} ${n[12]} ${n[13]}Z`;
}

const easeInOut = (v: number) => (v < 0.5 ? 2 * v * v : 1 - (-2 * v + 2) ** 2 / 2);

export function ClosingEye({ onCreate }: { onCreate: () => void }) {
  const rootRef = useRef<HTMLElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const path = pathRef.current;
    const img = imgRef.current;
    if (!root || !path || !img || !window.matchMedia('(prefers-reduced-motion: no-preference)').matches) return;

    let target = 0;
    let current = 0;
    let frame = 0;
    const draw = () => {
      // Segue o alvo com um pouco de atraso, até assentar.
      current += (target - current) * 0.14;
      if (Math.abs(target - current) < 0.001) current = target;
      const t = easeInOut(current);
      path.setAttribute('d', eyePath(t));
      img.style.transform = `scale(${(1.35 - 0.35 * t).toFixed(4)})`;
      frame = current === target ? 0 : requestAnimationFrame(draw);
    };
    const measure = () => {
      const top = root.getBoundingClientRect().top;
      const vh = window.innerHeight;
      target = Math.min(1, Math.max(0, (vh * 0.75 - top) / (vh * 0.7)));
      if (!frame) frame = requestAnimationFrame(draw);
    };

    // Começa fechado, já na posição certa para a rolagem atual.
    measure();
    current = target;
    draw();

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        window.addEventListener('scroll', measure, { passive: true });
        window.addEventListener('resize', measure);
        measure();
      } else {
        window.removeEventListener('scroll', measure);
        window.removeEventListener('resize', measure);
      }
    });
    observer.observe(root);
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <section ref={rootRef} className="lpv2-closing">
      <svg width="0" height="0" aria-hidden="true" className="lpv2-closing-defs">
        <clipPath id="lpv2-eye" clipPathUnits="objectBoundingBox">
          <path ref={pathRef} d={eyePath(1)} />
        </clipPath>
      </svg>
      <div className="lpv2-eye" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img ref={imgRef} src="/landing/olho-faixa.webp" alt="" width={1023} height={512} loading="lazy" decoding="async" />
      </div>
      <div className="lp-container">
        <h2>Veja o seu catálogo pronto agora.</h2>
        <p>É só digitar seu nome. A gente monta o catálogo com agendamento e você vê na hora como fica.</p>
        <button type="button" className="lp-btn lp-btn--primary lpv2-closing-cta" onClick={onCreate}>
          Ver meu catálogo grátis
        </button>
      </div>
    </section>
  );
}
