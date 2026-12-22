'use client';

import React, { useEffect, useRef } from 'react';

const LINES = ['É pra você,', 'Lash Designer', 'que atende'];
const HIGHLIGHT = 'sozinha';

/** "Não é sistema de salão" (2026-12-22, pedido da dona): para quem é o app,
 *  logo depois do topo, nas duas versões. Quando entra na tela, uma vez só:
 *  a foto do olho acende, "sistema de salão" é riscado, o título sobe letra a letra e "sozinha"
 *  ganha um brilho e um traço embaixo.
 *  Sem JS (ou com "reduzir movimento") fica tudo visível e parado: só o
 *  `data-motion`, posto pelo script, esconde. */
export function SoloStatement() {
  const ref = useRef<HTMLElement>(null);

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
      { threshold: 0.3 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  let i = 0;
  const letters = (text: string) =>
    text.split(' ').map((word, w) => (
      <React.Fragment key={w}>
        {w > 0 && ' '}
        <span className="lpv2-solo-word">
          {Array.from(word).map((letter, l) => (
            <span key={l} className="lpv2-solo-l" style={{ '--i': i++ } as React.CSSProperties}>
              {letter}
            </span>
          ))}
        </span>
      </React.Fragment>
    ));

  return (
    <section ref={ref} className="lpv2-solo">
      {/* Foto do Mega Volume atrás do texto, já desfocada no arquivo (leve no
          celular: sem `filter` no CSS). */}
      <div className="lpv2-solo-bg" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/landing/olho-fundo.webp" alt="" width={640} height={780} loading="lazy" decoding="async" />
      </div>
      <div className="lp-container">
        <p className="lpv2-solo-not">
          Não é <span>sistema de salão</span>
        </p>
        {/* As letras soltas são só visuais; o leitor de tela lê a frase inteira. */}
        <h2 className="lpv2-solo-title" aria-label={`${LINES.join(' ')} ${HIGHLIGHT}.`}>
          <span aria-hidden="true">
            {LINES.map((line) => (
              <span className="lpv2-solo-line" key={line}>
                {letters(line)}
              </span>
            ))}
            <span className="lpv2-solo-hl">
              {letters(HIGHLIGHT)}
              <svg viewBox="0 0 300 24" preserveAspectRatio="none">
                <path d="M2 17C80 3 205 1 298 10C205 7 88 10 2 17Z" />
              </svg>
            </span>
          </span>
        </h2>
        <p className="lpv2-solo-sub">
          Um catálogo lindo pra sua cliente.
          <br />
          <strong>Uma agenda organizada pra você.</strong>
        </p>
      </div>
    </section>
  );
}
