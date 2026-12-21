'use client';

import React from 'react';
import { BarChart3, ChevronRight, Clock, TrendingUp, Wallet } from 'lucide-react';
import { GradientHeader } from '@/components/app-shell/GradientHeader';
import { StatCard } from '@/components/app-shell/StatCard';
import { ViewCatalogCard } from '@/components/app-shell/ViewCatalogCard';
import { EditCatalogCard } from '@/components/app-shell/EditCatalogCard';
import { ShareCatalogCard } from '@/components/app-shell/ShareCatalogCard';
import { TodayAgendaCard } from '@/components/inicio/InicioCards';
import { localDateTimeToUTC } from '@/lib/scheduling/availability';
import type { AgendaAppointment } from '@/lib/scheduling/agenda-service';

/** A tela Início dos tutoriais (2026-12-21, pedido da dona: a tela vazia não
 *  ficava legal) — os cartões REAIS do Início (`TodayAgendaCard`, `StatCard`,
 *  `ViewCatalogCard`, `EditCatalogCard`, `ShareCatalogCard`) com dados de
 *  exemplo de um dia normal. `shareButton` é o botão do cartão "Compartilhe
 *  seu Catálogo" (o tutorial do link anima ele). Os links apontam para o
 *  estúdio de quem assiste, mas a cena é `inert`: nada responde a toque. */

function todayAppointment(id: string, time: string, minutes: number, client: string, service: string, status: AgendaAppointment['status']): AgendaAppointment {
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
  const start = localDateTimeToUTC(today, time);
  return {
    id,
    service_title: service,
    items: [{ title: service, duration_minutes: minutes, price: null }],
    duration_minutes: minutes,
    price_snapshot: null,
    total_price: null,
    amount_received: null,
    client_id: `c-${id}`,
    client_name: client,
    client_whatsapp: '',
    client_notes: null,
    notes: null,
    starts_at: start.toISOString(),
    ends_at: new Date(start.getTime() + minutes * 60000).toISOString(),
    status,
    origin: 'catalog',
    canceled_by: null,
    canceled_at: null,
    cancel_reason: null,
    manage_token: 'exemplo',
  };
}

const TODAY = [
  todayAppointment('h1', '09:00', 90, 'Ana Souza', 'Clássico Fio a Fio', 'confirmed'),
  todayAppointment('h2', '11:00', 120, 'Juliana Alves', 'Volume Brasileiro', 'confirmed'),
  todayAppointment('h3', '15:00', 60, 'Carla Mendes', 'Lash Lifting', 'pending'),
];

export function TutorialHome({ slug, shareButton }: { slug: string; shareButton?: React.ReactNode }) {
  return (
    <main className="px-5 pt-6 pb-6 flex flex-col gap-4">
      <GradientHeader tone="light" className="pt-5 pb-5">
        <h2 className="font-serif-pro font-bold text-3xl">Olá, Bella!</h2>
        <p className="text-[15px] text-rose-800/70 mt-1.5 italic">Bem-vinda ao seu Studio! ✨</p>
      </GradientHeader>

      <TodayAgendaCard slug={slug} appointments={TODAY} />

      <div className="grid grid-cols-2 gap-3">
        <StatCard icon={Clock} label="Aguardando você" value={1} tone="amber" />
        <StatCard icon={Wallet} label="Faturado hoje" value="R$ 270" />
        <StatCard icon={TrendingUp} label="Faturado no mês" value="R$ 4.380" />
        <StatCard
          icon={BarChart3}
          label="Relatórios"
          value={
            <span className="inline-flex items-center gap-1">
              Ver <ChevronRight className="w-5 h-5" />
            </span>
          }
        />
      </div>

      <ViewCatalogCard slug={slug} />
      <EditCatalogCard slug={slug} />

      {shareButton && <ShareCatalogCard schedulingLive>{shareButton}</ShareCatalogCard>}
    </main>
  );
}
