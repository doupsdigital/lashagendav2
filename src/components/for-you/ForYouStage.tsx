'use client';

import React, { useEffect, useState } from 'react';
import type { ForYouProduct } from '@/lib/for-you-products';

const EVERY_MS = 2800;

/** Telas reais do produto passando sozinhas, a da frente em destaque. Quem
 *  pediu menos movimento no aparelho troca só pelas bolinhas. */
export const ForYouStage: React.FC<{ product: ForYouProduct }> = ({ product }) => {
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(true);
  const total = product.shots.length;

  useEffect(() => {
    if (!auto || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => setActive((i) => (i + 1) % total), EVERY_MS);
    return () => window.clearInterval(id);
  }, [auto, total]);

  const show = (i: number) => {
    setAuto(false);
    setActive(i);
  };

  return (
    <div className="overflow-hidden pt-7 pb-4" style={{ background: `linear-gradient(135deg, ${product.gradient[0]}, ${product.gradient[1]})` }}>
      <div className="relative h-[250px]" aria-hidden="true">
        {product.shots.map((shot, i) => {
          const offset = ((i - active + total + 1) % total) - 1; // -1 esquerda, 0 frente, 1 direita
          return (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={shot.src}
              src={shot.src}
              alt=""
              width={360}
              height={640}
              onClick={() => show(i)}
              className="absolute left-1/2 top-0 h-[250px] w-auto rounded-2xl border-[3px] border-white/90 object-cover shadow-2xl transition-all duration-700 ease-out motion-reduce:transition-none"
              style={{
                transform: `translateX(calc(-50% + ${offset * 96}px)) scale(${offset === 0 ? 1 : 0.78}) rotate(${offset * 6}deg)`,
                zIndex: offset === 0 ? 2 : 1,
                opacity: offset === 0 ? 1 : 0.6,
              }}
            />
          );
        })}
      </div>
      <p key={active} className="mt-4 px-6 text-center text-[15px] font-semibold text-white">
        {product.shots[active].caption}
      </p>
      <div className="flex justify-center">
        {product.shots.map((shot, i) => (
          <button key={shot.src} type="button" onClick={() => show(i)} aria-label={`Ver: ${shot.caption}`} aria-current={i === active} className="p-2.5">
            <span className={`block h-2 rounded-full transition-all ${i === active ? 'w-5' : 'w-2 opacity-50'}`} style={{ backgroundColor: '#fff' }} />
          </button>
        ))}
      </div>
    </div>
  );
};
