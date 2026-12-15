'use client';

import React, { useEffect, useRef } from 'react';
import { LashPhoto } from './LashPhoto';

/** O "palco" do gerador (2026-12-15, só em `/lash-nova`): o clímax da
 *  página, depois que ela viu o App por dentro. Quando a seção entra na
 *  tela:
 *  1. a foto dos cílios (close de volume russo) surge atrás do cartão e
 *     fica viva em loop: aproximação lenta, uma luz de estúdio passando
 *     pelos fios e um brilho rosa que respira (CSS, bloco 16);
 *  2. o cartão sobe com um pequeno salto;
 *  3. o título entra palavra por palavra.
 *  O brilho dourado no botão e a capa com o nome ao vivo ficam no CSS e em
 *  `PreviewGenerator`.
 *
 *  Uma vez só. Sem JS (ou com "reduzir movimento") tudo aparece pronto: os
 *  atributos `data-motion`/`data-on`, postos aqui, são a única coisa que
 *  segura a entrada. */
export function GeneratorStage({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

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
      { threshold: 0.25 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className="lpv2-gen-stage">
      <LashPhoto className="lpv2-lphoto--gen" />
      {children}
    </div>
  );
}
