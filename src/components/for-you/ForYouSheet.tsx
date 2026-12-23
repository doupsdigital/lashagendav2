'use client';

import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Check, ExternalLink, X } from 'lucide-react';
import { forYouUrl, type ForYouProduct } from '@/lib/for-you-products';
import { ForYouStage } from './ForYouStage';

interface ForYouSheetProps {
  product: ForYouProduct;
  /** De onde abriu: vai na marcação do link. */
  from: 'para-voce' | 'inicio';
  onClose: () => void;
  onVisit: () => void;
}

/** O produto por dentro, sem sair do app. Só o "Conhecer" leva para fora. */
export const ForYouSheet: React.FC<ForYouSheetProps> = ({ product, from, onClose, onVisit }) => {
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  return createPortal(
    <div className="font-body-pro fixed inset-0 z-[60] flex items-end justify-center" role="dialog" aria-modal="true" aria-label={product.name} data-for-you-sheet={product.key}>
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-t-3xl bg-surface shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar"
          className="absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-black/30 text-white"
        >
          <X className="h-5 w-5" />
        </button>
        <ForYouStage product={product} />
        <div className="px-6 pt-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
          <h2 className="font-serif-pro text-2xl font-bold leading-tight text-ink">{product.name}</h2>
          <ul className="mt-3 flex flex-col gap-2.5">
            {product.benefits.map((b) => (
              <li key={b} className="flex items-start gap-2.5 text-[15px] leading-snug text-ink">
                <Check className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />
                {b}
              </li>
            ))}
          </ul>
          <a
            href={forYouUrl(product, from)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onVisit}
            className="mt-5 flex h-12 items-center justify-center gap-2 rounded-xl bg-rose-600 text-[16px] font-bold text-white transition active:scale-95"
          >
            Conhecer · {product.price} <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </a>
          <p className="mt-2.5 text-center text-sm text-ink-soft">{product.terms} Abre a página do produto, fora do app.</p>
        </div>
      </div>
    </div>,
    document.body
  );
};
