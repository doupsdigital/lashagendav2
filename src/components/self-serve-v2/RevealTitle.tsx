'use client';

import React, { useEffect, useRef } from 'react';

/** Título que entra palavra por palavra (2026-12-15, só em `/lash-nova`):
 *  quando ele entra na tela, as palavras sobem uma a uma por trás de uma
 *  "janela"; o trecho com `mark` ganha depois uma faixa rosa por baixo. Só
 *  uma vez. Sem JS (ou com "reduzir movimento") fica tudo visível: o
 *  atributo `data-motion`, posto pelo script, é a única coisa que esconde.
 *
 *  `parts`: pedaços do título, em ordem. `hl: 'mark'` = cor de destaque +
 *  faixa (o trecho não quebra linha: use só em trechos curtos); `hl:
 *  'color'` = só a cor; `br` = quebra de linha depois do pedaço. */
export interface TitlePart {
  text: string;
  hl?: 'mark' | 'color';
  br?: boolean;
}

export function RevealTitle({ parts, className = '' }: { parts: TitlePart[]; className?: string }) {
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
    text.split(' ').map((word) => {
      const index = i++;
      return (
        <React.Fragment key={index}>
          <span className="lpv2-w" style={{ '--i': index } as React.CSSProperties}>
            <span>{word}</span>
          </span>{' '}
        </React.Fragment>
      );
    });

  return (
    <h2 ref={ref} className={`lp-section-title lpv2-rtitle ${className}`}>
      {parts.map((part, p) => {
        const content = part.hl ? (
          <span
            className={part.hl === 'mark' ? 'lpv2-rhl lpv2-rhl--mark' : 'lpv2-rhl'}
            style={{ '--i': i + part.text.split(' ').length } as React.CSSProperties}
          >
            {words(part.text)}
          </span>
        ) : (
          words(part.text)
        );
        return (
          <React.Fragment key={p}>
            {content}
            {part.br && <br />}
          </React.Fragment>
        );
      })}
    </h2>
  );
}
