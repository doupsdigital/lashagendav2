'use client';

import React, { useCallback, useState } from 'react';
import { BookOpen, CalendarHeart, ChevronRight, Sparkles } from 'lucide-react';
import { capture } from '@/lib/analytics';
import { FOR_YOU_AVAILABLE, type ForYouProduct } from '@/lib/for-you-products';
import { ForYouSheet } from './ForYouSheet';

const ICONS: Record<ForYouProduct['key'], React.ElementType> = {
  'manual-lash': BookOpen,
  'agenda-lotada': CalendarHeart,
  lashbox: Sparkles,
};

/** Produtos da tela "Para você" (2026-12-23): "Ver por dentro" abre o mesmo
 *  painel animado do cartão do Início; só o "Conhecer" de lá sai do app. */
export const ForYouList: React.FC = () => {
  const [open, setOpen] = useState<ForYouProduct | null>(null);
  const close = useCallback(() => setOpen(null), []);

  return (
    <>
      {FOR_YOU_AVAILABLE.map((p) => {
        const Icon = ICONS[p.key];
        return (
          <section key={p.key} className="overflow-hidden rounded-3xl bg-surface border border-linen">
            <div className="h-14" style={{ background: `linear-gradient(120deg, ${p.gradient[0]}, ${p.gradient[1]})` }} />
            <div className="px-5 pb-5">
              <div
                className="-mt-6 w-12 h-12 rounded-2xl border-[3px] border-surface flex items-center justify-center"
                style={{ background: p.tileBg, color: p.tileInk }}
              >
                <Icon className="w-6 h-6" />
              </div>
              <h2 className="mt-3 text-[18px] font-bold text-ink">{p.name}</h2>
              <p className="mt-1 text-[15px] leading-snug text-ink-soft">{p.description}</p>
              <div className="mt-4 flex items-center justify-between gap-3">
                <span className="text-[16px] font-bold text-rose-700">{p.price}</span>
                <button
                  type="button"
                  onClick={() => {
                    capture('for_you_open', { product: p.key, from: 'para-voce' });
                    setOpen(p);
                  }}
                  className="h-12 pl-6 pr-4 rounded-full bg-rose-600 text-white text-[15px] font-bold inline-flex items-center gap-1.5 active:scale-95 transition"
                >
                  Ver por dentro <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </section>
        );
      })}
      {open && (
        <ForYouSheet
          product={open}
          from="para-voce"
          onClose={close}
          onVisit={() => capture('for_you_visit', { product: open.key, from: 'para-voce' })}
        />
      )}
    </>
  );
};
