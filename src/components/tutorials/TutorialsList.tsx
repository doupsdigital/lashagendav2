'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { PlayCircle, ChevronRight, Crown } from 'lucide-react';
import { TUTORIALS, TUTORIAL_SECTIONS, findTutorial, type Tutorial } from '@/lib/tutorials';
import { TutorialPlayer } from './TutorialPlayer';

/** Lista da tela "Tutoriais" (2026-12-21). Cada linha abre o player; o
 *  `?t=<chave>` na URL (vindo do cartão do Início) já abre um direto.
 *  `group="pro"`: só os do Pro (tela "Recursos Pro"); na lista principal, eles
 *  ficam atrás do cartão "Recursos Pro".
 *
 *  Agrupada por momento de uso (`TUTORIAL_SECTIONS`), com linhas compactas
 *  sem a descrição (2026-12-21, pedido da dona: eram cartões demais). A
 *  descrição continua no player. */
export function TutorialsList({ slug, group = 'basico' }: { slug: string; group?: 'basico' | 'pro' }) {
  const [open, setOpen] = useState<Tutorial | null>(null);
  const list = TUTORIALS.filter((t) => (group === 'pro' ? t.pro : !t.pro));

  const sections: { title: string | null; items: Tutorial[] }[] =
    group === 'pro'
      ? [{ title: null, items: list }]
      : (() => {
          const grouped = TUTORIAL_SECTIONS.map((sec) => ({
            title: sec.title,
            items: sec.keys.map((k) => list.find((t) => t.key === k)).filter((t): t is Tutorial => Boolean(t)),
          }));
          const used = new Set<string>(TUTORIAL_SECTIONS.flatMap((sec) => sec.keys));
          const rest = list.filter((t) => !used.has(t.key));
          return [...grouped, ...(rest.length > 0 ? [{ title: 'Mais tutoriais', items: rest }] : [])];
        })();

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
      <div className="flex flex-col gap-6">
        {sections
          .filter((sec) => sec.items.length > 0)
          .map((sec, i) => (
            <section key={sec.title ?? i}>
              {sec.title && (
                <h2 className="px-1 mb-2 text-[13px] font-bold uppercase tracking-wider text-ink-soft">{sec.title}</h2>
              )}
              {/* Um cartão por grupo, no rosa da paleta (contraste com o fundo
                  cinza-claro da tela), com uma linha por tutorial. */}
              <ul className="rounded-2xl bg-rose-200 border border-rose-300 divide-y divide-rose-300 overflow-hidden">
                {sec.items.map((t) => (
                  <li key={t.key}>
                    <button
                      type="button"
                      onClick={() => setOpen(t)}
                      className="w-full flex items-center gap-3 px-4 py-3 text-left active:bg-rose-300/60 transition-colors"
                    >
                      <span className="w-10 h-10 rounded-xl bg-white text-rose-700 flex items-center justify-center shrink-0">
                        <PlayCircle className="w-5 h-5" />
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="block text-[16px] font-bold text-ink leading-tight">{t.title}</span>
                        <span className="block text-[12px] font-bold text-rose-800 mt-0.5">{t.seconds} segundos</span>
                      </span>
                      <ChevronRight className="w-5 h-5 text-rose-700 shrink-0" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}

        {group === 'basico' && (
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
        )}
      </div>
      {group === 'pro' && list.length === 0 && (
        <p className="text-[15px] text-ink-soft text-center py-6">Os tutoriais do Pro estão chegando.</p>
      )}
      <p className="text-[14px] text-ink-soft text-center mt-4">Novos tutoriais vão chegando por aqui.</p>
      {open && <TutorialPlayer tutorial={open} slug={slug} onClose={close} />}
    </>
  );
}
