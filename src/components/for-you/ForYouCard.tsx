'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronRight, X } from 'lucide-react';
import { capture } from '@/lib/analytics';
import { nextForYou, parseForYouMemory, rememberForYou, type ForYouKey } from '@/lib/for-you-pick';
import { FOR_YOU_PRODUCTS } from '@/lib/for-you-products';
import { ForYouSheet } from './ForYouSheet';

interface ForYouCardProps {
  slug: string;
  /** Produtos na ordem de oferta (`forYouOrder`). */
  order: ForYouKey[];
  /** Só fora de produção (`?paravoce=lashbox`): mostra este, sem as regras. */
  forced?: ForYouKey;
}

const memoryKey = (slug: string) => `la_para_voce_${slug}`;

function readMemory(slug: string) {
  try {
    return parseForYouMemory(window.localStorage.getItem(memoryKey(slug)));
  } catch {
    return parseForYouMemory(null);
  }
}

/** Cartão "Para você" no fim do Início (2026-12-23): um produto por vez, com o
 *  X para dispensar. Fechou ou foi conhecer, descansa 14 dias e volta com
 *  outro. O descanso fica no aparelho; o pior caso é ela ver de novo em outro. */
export const ForYouCard: React.FC<ForYouCardProps> = ({ slug, order, forced }) => {
  const [key, setKey] = useState<ForYouKey | null>(null);
  const [open, setOpen] = useState(false);
  const cardRef = useRef<HTMLElement>(null);
  const signature = order.join('|');

  useEffect(() => {
    setKey(forced ?? nextForYou(order, readMemory(slug)));
    // `order` muda de referência a cada render; `signature` cobre o conteúdo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, signature, forced]);

  // "Viu" só quando o cartão entra de verdade na tela (ele fica no fim).
  useEffect(() => {
    const el = cardRef.current;
    if (!key || !el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        capture('for_you_view', { product: key, from: 'inicio' });
        io.disconnect();
      },
      { threshold: 0.6 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [key]);

  const rest = useCallback(() => {
    if (!key || forced) return;
    try {
      window.localStorage.setItem(memoryKey(slug), JSON.stringify(rememberForYou(order, readMemory(slug), key)));
    } catch {
      // sem armazenamento: some só até a próxima visita.
    }
  }, [key, forced, slug, order]);

  const closeSheet = useCallback(() => setOpen(false), []);
  const product = FOR_YOU_PRODUCTS.find((p) => p.key === key);
  if (!product) return null;

  return (
    <>
      <section
        ref={cardRef}
        data-for-you={product.key}
        className="relative overflow-hidden rounded-2xl"
        style={{ background: `linear-gradient(120deg, ${product.gradient[0]}, ${product.gradient[1]})` }}
      >
        <button
          type="button"
          onClick={() => {
            capture('for_you_open', { product: product.key, from: 'inicio' });
            setOpen(true);
          }}
          className="flex min-h-[172px] w-full items-stretch text-left text-white transition-transform active:scale-[0.99]"
        >
          <span className="flex min-w-0 flex-1 flex-col items-start justify-center py-5 pl-5 pr-3">
            <span className="text-[13px] font-semibold text-white/85">Para você</span>
            <span className="mt-1 font-serif-pro text-[19px] font-bold leading-tight">{product.pitch}</span>
            <span className="mt-3.5 inline-flex h-10 items-center gap-1 rounded-full pl-4 pr-3 text-[14px] font-bold" style={{ backgroundColor: '#fff', color: product.gradient[0] }}>
              Ver por dentro <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </span>
          <span className="relative w-[128px] shrink-0" aria-hidden="true">
            {[1, 0].map((i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={i}
                src={product.shots[i].src}
                alt=""
                width={360}
                height={640}
                loading="lazy"
                className={`absolute w-[92px] rounded-xl border-2 border-white/90 shadow-xl ${i === 0 ? 'left-0 top-9 -rotate-6' : 'left-9 top-14 rotate-6 opacity-90'}`}
              />
            ))}
          </span>
        </button>
        <button
          type="button"
          onClick={() => {
            capture('for_you_close', { product: product.key, from: 'inicio' });
            rest();
            setKey(null);
          }}
          aria-label="Não mostrar agora"
          className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center text-white"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-black/35">
            <X className="h-4 w-4" />
          </span>
        </button>
      </section>
      {open && (
        <ForYouSheet
          product={product}
          from="inicio"
          onClose={closeSheet}
          onVisit={() => {
            capture('for_you_visit', { product: product.key, from: 'inicio' });
            rest();
          }}
        />
      )}
    </>
  );
};
