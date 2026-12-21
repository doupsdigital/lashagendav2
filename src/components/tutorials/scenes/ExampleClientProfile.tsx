'use client';

import React from 'react';
import { CalendarPlus, ChevronLeft, MessageCircle } from 'lucide-react';

/** Topo do perfil de uma cliente de exemplo (2026-12-21), igual ao do
 *  `ClientProfileClient`: voltar, inicial e nome, "Agendar" e WhatsApp. O
 *  perfil de verdade busca histórico, ficha e fidelidade no servidor; os
 *  tutoriais Pro desenham só este topo e põem embaixo (`children`) o cartão
 *  que importa para o tutorial. */
export function ExampleClientProfile({ name, children }: { name: string; children?: React.ReactNode }) {
  const createdAt = new Date(Date.now() - 1000 * 60 * 60 * 24 * 40).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
  return (
    <main className="px-5 pt-6 pb-6 flex flex-col gap-4">
      <span className="self-start flex items-center gap-1 text-[15px] font-semibold text-ink-soft -ml-1">
        <ChevronLeft className="w-4 h-4" /> Clientes
      </span>
      <div className="flex items-center gap-4">
        <div className="w-14 h-14 rounded-full bg-rose-100 text-rose-700 text-xl font-bold flex items-center justify-center shrink-0">
          {name.trim().charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0">
          <h2 className="font-serif-pro font-bold text-2xl text-ink leading-tight">{name}</h2>
          <p className="text-sm text-ink-soft">Chegou pelo catálogo em {createdAt}</p>
        </div>
      </div>
      <span className="h-12 rounded-xl bg-rose-600 text-white text-[15px] font-bold flex items-center justify-center gap-2">
        <CalendarPlus className="w-5 h-5" /> Agendar
      </span>
      <span className="h-12 rounded-xl border border-linen bg-surface text-ink text-[15px] font-bold flex items-center justify-center gap-2">
        <MessageCircle className="w-5 h-5 text-emerald-600" /> WhatsApp · (11) 99999-9999
      </span>
      {children}
    </main>
  );
}
