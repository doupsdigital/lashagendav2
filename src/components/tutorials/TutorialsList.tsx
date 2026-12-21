'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { PlayCircle, ChevronRight, Crown } from 'lucide-react';
import { TUTORIALS, findTutorial, type Tutorial } from '@/lib/tutorials';
import { TutorialPlayer } from './TutorialPlayer';

/** Lista da tela "Tutoriais" (2026-12-21). Cada cartão abre o player; o
 *  `?t=<chave>` na URL (vindo do cartão do Início) já abre um direto.
 *  `group="pro"`: só os do Pro (tela "Recursos Pro"); na lista principal, eles
 *  ficam atrás do cartão "Recursos Pro". */
export function TutorialsList({ slug, group = 'basico' }: { slug: string; group?: 'basico' | 'pro' }) {
  const [open, setOpen] = useState<Tutorial | null>(null);
  const list = TUTORIALS.filter((t) => (group === 'pro' ? t.pro : !t.pro));

  useEffect(() => {
    const key = new URLSearchParams(window.location.search).get('t');
    const found = findTutorial(key);
    if (found) setOpen(found);
  }, []);

  const close = useCallback(() => {
    setOpen(null);
    // Tira o `?t=` para o "voltar" do navegador não reabrir.
    if (window.location.search) window.history.replaceState(null, '', window.location.pathname);
  }, []);

  return (
    <>
      {/* Cartões no rosa da paleta (2026-12-21, pedido da dona: contraste com o
          fundo cinza-claro da tela). */}
      <ul className="flex flex-col gap-3">
        {list.map((t) => (
          <li key={t.key}>
            <button
              type="button"
              onClick={() => setOpen(t)}
              className="w-full flex items-center gap-4 rounded-2xl p-4 bg-rose-200 border border-rose-300 text-left active:scale-[0.98] transition"
            >
              <span className="w-12 h-12 rounded-xl bg-white text-rose-700 flex items-center justify-center shrink-0">
                <PlayCircle className="w-6 h-6" />
              </span>
              <span className="flex-1 min-w-0">
                <span className="block text-[16px] font-bold text-ink leading-tight">{t.title}</span>
                <span className="block text-[14px] text-rose-950/75 leading-snug mt-0.5">{t.description}</span>
                <span className="block text-[12px] font-bold text-rose-800 mt-1">{t.seconds} segundos</span>
              </span>
              <ChevronRight className="w-5 h-5 text-rose-700 shrink-0" />
            </button>
          </li>
        ))}
        {group === 'basico' && (
          <li>
            <Link
              href={`/app/${slug}/tutoriais/pro`}
              className="w-full flex items-center gap-4 rounded-2xl p-4 bg-gradient-to-br from-rose-700 to-rose-500 text-left text-white shadow-sm active:scale-[0.98] transition"
            >
              <span className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                <Crown className="w-6 h-6" />
              </span>
              <span className="flex-1 min-w-0">
                <span className="block text-[16px] font-bold leading-tight">Recursos Pro</span>
                <span className="block text-[14px] text-white/85 leading-snug mt-0.5">
                  Ficha da cliente, cartão fidelidade e sinal contra falta.
                </span>
              </span>
              <ChevronRight className="w-5 h-5 text-white/85 shrink-0" />
            </Link>
          </li>
        )}
      </ul>
      {group === 'pro' && list.length === 0 && (
        <p className="text-[15px] text-ink-soft text-center py-6">Os tutoriais do Pro estão chegando.</p>
      )}
      <p className="text-[14px] text-ink-soft text-center mt-2">Novos tutoriais vão chegando por aqui.</p>
      {open && <TutorialPlayer tutorial={open} slug={slug} onClose={close} />}
    </>
  );
}
