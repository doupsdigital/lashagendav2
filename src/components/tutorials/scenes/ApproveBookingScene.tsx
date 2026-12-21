'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Calendar } from 'lucide-react';
import { GradientHeader } from '@/components/app-shell/GradientHeader';
import { PendingPanel } from '@/components/agenda/PendingPanel';
import { DayTimeline } from '@/components/agenda/DayTimeline';
import { ApproveModal } from '@/components/agenda/ApproveModal';
import { SuccessModal, buildSuccessSummary } from '@/components/agenda/SuccessModal';
import { localDateTimeToUTC } from '@/lib/scheduling/availability';
import type { AgendaAppointment } from '@/lib/scheduling/agenda-service';
import type { BusinessHoursConfigRow } from '@/lib/scheduling/config-service';
import type { SceneProps } from '../TutorialPlayer';

/** Tutorial "Aprovar um agendamento" (2026-12-21) — com os componentes REAIS
 *  da Agenda (`GradientHeader`, `PendingPanel`, `DayTimeline`, `ApproveModal`
 *  e `SuccessModal`), na ordem do app de verdade:
 *
 *    aviso amarelo "1 aguardando confirmação" → "Ver" → "Aprovar" → "Confirmar
 *    e avisar no WhatsApp" (Confirmando…) → "Agendamento Confirmado!" →
 *    "Concluir e Fechar" → o horário fica confirmado na linha do dia.
 *
 *  O dia é sempre amanhã (o pedido nunca fica "já passou"). A barra de título
 *  ("Agenda") e as setas de data são desenhadas aqui (as de verdade dependem
 *  do app instalado e de links). Seletor que deixar de existir avisa no
 *  console (PLAYBOOK_IA.md, seção 4). */

const ALL_DAYS: BusinessHoursConfigRow[] = [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
  weekday,
  start_time: '09:00:00',
  end_time: '18:00:00',
}));

function tomorrowInSaoPaulo(): string {
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
  const d = new Date(`${today}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

function appointment(
  id: string,
  dateStr: string,
  time: string,
  minutes: number,
  client: string,
  service: string,
  price: number,
  status: AgendaAppointment['status']
): AgendaAppointment {
  const start = localDateTimeToUTC(dateStr, time);
  return {
    id,
    service_title: service,
    items: [{ title: service, duration_minutes: minutes, price }],
    duration_minutes: minutes,
    price_snapshot: `R$ ${price}`,
    total_price: price,
    amount_received: null,
    client_id: `c-${id}`,
    client_name: client,
    client_whatsapp: '5511999999999',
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

const PENDING_ID = 'tut-pedido';

const SEL = {
  toggle: '[data-action="pending-toggle"]',
  approve: '[data-action="approve"]',
  approveWhatsapp: '[data-action="approve-whatsapp"]',
  close: '[data-action="success-close"]',
};

const noop = () => {};

export function ApproveBookingScene({ runId, root, tap, caption, onEnd }: SceneProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const day = tomorrowInSaoPaulo();
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });

  const start = () => {
    const pending = appointment(PENDING_ID, day, '14:00', 120, 'Juliana Alves', 'Volume Brasileiro', 150, 'pending');
    return {
      pending: [pending],
      dayAppts: [appointment('tut-ana', day, '10:00', 90, 'Ana Souza', 'Clássico Fio a Fio', 120, 'confirmed'), pending],
    };
  };

  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState<AgendaAppointment[]>(() => start().pending);
  const [dayAppts, setDayAppts] = useState<AgendaAppointment[]>(() => start().dayAppts);
  const [approve, setApprove] = useState<AgendaAppointment | null>(null);
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState<ReturnType<typeof buildSuccessSummary> | null>(null);

  useEffect(() => {
    const first = start();
    setOpen(false);
    setPending(first.pending);
    setDayAppts(first.dayAppts);
    setApprove(null);
    setBusy(false);
    setSuccess(null);

    const timers: ReturnType<typeof setTimeout>[] = [];
    // Mesmo ritmo aprovado nos outros tutoriais (PACE 1,4).
    const PACE = 1.4;
    const at = (ms: number, run: () => void) => timers.push(setTimeout(run, ms * PACE));
    const pendingAppt = first.pending[0];

    at(0, () => caption('Esta é a sua Agenda. Pedidos novos ficam no aviso amarelo.'));

    // 1. Abrir os pedidos.
    at(1400, () => caption('Toque em “Ver” para abrir os pedidos que aguardam confirmação.', 1));
    at(2200, () => tap(SEL.toggle));
    at(2600, () => setOpen(true));

    // 2. Conferir e aprovar.
    at(3600, () => caption('Confira a cliente, o dia e o serviço. Toque em “Aprovar”.', 2));
    at(4600, () => tap(SEL.approve));
    at(5000, () => setApprove(pendingAppt));

    // 3. Confirmar avisando no WhatsApp.
    at(6000, () => caption('Toque em “Confirmar e avisar no WhatsApp”.', 3));
    at(7000, () => tap(SEL.approveWhatsapp));
    at(7300, () => setBusy(true));
    at(7600, () => caption('O WhatsApp abre com a mensagem pronta para a cliente. É só enviar.', 3));
    at(8800, () => {
      setBusy(false);
      setApprove(null);
      setSuccess(buildSuccessSummary(pendingAppt, 'Agendamento Confirmado!'));
    });

    // 4. Fechar: o pedido sai do aviso e fica confirmado na linha do dia.
    at(10300, () => caption('Toque em “Concluir e Fechar”.', 4));
    at(11100, () => tap(SEL.close));
    at(11400, () => {
      setSuccess(null);
      setPending([]);
      setDayAppts((list) => list.map((a) => (a.id === PENDING_ID ? { ...a, status: 'confirmed' } : a)));
    });
    at(11800, () => {
      const card = Array.from(root()?.querySelectorAll<HTMLElement>('[role="button"]') ?? []).find((el) =>
        el.textContent?.includes('Juliana Alves')
      );
      if (card) card.classList.add('tut-glow');
      else console.warn('[tutorial] não achei o cartão confirmado na linha do dia — o roteiro precisa de ajuste.');
      caption('Prontinho! O horário está confirmado na sua agenda.', 'fim');
    });
    at(16500, onEnd);

    return () => timers.forEach(clearTimeout);
    // `tap`, `root`, `caption` e `onEnd` são estáveis (useCallback no player).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runId]);

  const weekday = new Date(`${day}T12:00:00Z`).toLocaleDateString('pt-BR', { weekday: 'long', timeZone: 'America/Sao_Paulo' });
  const dateLabel = new Date(`${day}T12:00:00Z`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', timeZone: 'America/Sao_Paulo' });

  return (
    <div ref={scrollRef} className="tut-scroll bg-cream text-ink font-body-pro">
      <header className="sticky top-0 z-20 h-[60px] bg-surface border-b border-linen flex items-center justify-center relative px-4">
        <h1 className="font-serif-pro font-semibold text-2xl text-ink leading-tight">Agenda</h1>
        <Calendar className="absolute right-4 w-5 h-5 text-ink-soft" />
      </header>
      <main className="px-5 pt-6 pb-6 flex flex-col gap-5">
        <GradientHeader showSparkles={false}>
          <div className="min-w-0">
            <h2 className="font-serif-pro font-bold text-2xl leading-tight">{weekday.charAt(0).toUpperCase() + weekday.slice(1)}</h2>
            <p className="text-[15px] text-white/80 mt-0.5 truncate">Amanhã · {dateLabel}</p>
          </div>
        </GradientHeader>

        <div className="flex flex-col gap-4">
          <PendingPanel
            appointments={pending}
            open={open}
            onToggle={noop}
            onApprove={noop}
            onReject={noop}
            prizeClientIds={[]}
          />
          <DayTimeline
            dateStr={day}
            todayStr={today}
            appointments={dayAppts}
            businessHours={ALL_DAYS}
            scheduleBlocks={[]}
            onSlotClick={noop}
            onBlockClick={noop}
            onAppointmentClick={noop}
            onApprove={noop}
          />
        </div>
      </main>

      {approve && <ApproveModal appointment={approve} busy={busy} onClose={noop} onConfirm={noop} />}
      {success && <SuccessModal {...success} onClose={noop} />}
    </div>
  );
}
