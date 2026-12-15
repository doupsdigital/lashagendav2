import React from 'react';

/** Foto dos cílios com loop (2026-12-15, só em `/lash-nova`): close de
 *  volume russo (`cilios-faixa.webp`, 34 KB, recortado de
 *  `mural/volume-russo.webp`) que se desfaz no fundo pelas bordas. Usada
 *  atrás do cartão do gerador e atrás do cartão do topo.
 *
 *  Loop no CSS (bloco 16), só `transform`/`opacity`: aproximação lenta, uma
 *  luz de estúdio atravessando os fios e um brilho rosa que respira. Quem
 *  usa decide quando o loop liga e onde a foto fica (`className`). */
export const LashPhoto = React.forwardRef<HTMLDivElement, { className?: string; priority?: 'low' | 'auto' }>(
  function LashPhoto({ className = '', priority = 'auto' }, ref) {
    return (
      <div ref={ref} className={`lpv2-lphoto ${className}`} aria-hidden="true">
        <div className="lpv2-lphoto-in">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/landing/cilios-faixa.webp"
            alt=""
            width={820}
            height={450}
            decoding="async"
            loading={priority === 'low' ? 'eager' : 'lazy'}
            fetchPriority={priority === 'low' ? 'low' : undefined}
          />
          <span className="lpv2-lphoto-sweep" />
        </div>
      </div>
    );
  }
);
