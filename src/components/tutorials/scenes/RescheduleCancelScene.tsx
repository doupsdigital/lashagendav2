'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Calendar } from 'lucide-react';
import { GradientHeader } from '@/components/app-shell/GradientHeader';
import { PendingPanel } from '@/components/agenda/PendingPanel';
import { DayTimeline } from '@/components/agenda/DayTimeline';
import { AppointmentDetailView, type DetailPanel } from '@/components/agenda/AppointmentDetailSheet';
import { RejectModalView } from '@/components/agenda/RejectModal';
import { SuccessModal, buildSuccessSummary } from '@/components/agenda/SuccessModal';
import { localDateTimeToUTC } from '@/lib/scheduling/availability';
import type { AgendaAppointment } from '@/lib/scheduling/agenda-service';
import type { SceneProps } from '../TutorialPlayer';
import { scrollToChild } from './scroll';
import { ALL_DAYS, dayLabels, exampleAppointment, todayInSaoPaulo, tomorrowInSaoPaulo } from './agenda-examples';

/** Tutorial "Remarcar ou cancelar" (2026-12-21) — com os componentes REAIS da
 *  Agenda (`DayTimeline`, o detalhe do horário `AppointmentDetailView`, o
 *  modal de cancelar `RejectModalView` e o `SuccessModal`), na ordem do app:
 *
 *    horário → "Remarcar" → novo horário → "Remarcar e avisar no WhatsApp" →
 *    "Agendamento Remarcado!" → o horário muda de lugar; outro horário →
 *    "Cancelar" → motivo → "Cancelar e avisar no WhatsApp" → "Agendamento
 *    Cancelado" → vai para "Cancelado neste dia" e o horário fica livre.
 *
 *  O dia é sempre amanhã. A barra "Agenda" é desenhada aqui. Seletor que
 *  deixar de existir avisa no console (PLAYBOOK_IA.md, seção 4). */

const ANA = 'tut-ana';
const JULIANA = 'tut-juliana';
const NEW_TIME = '16:00';
const REASON = 'Tive um imprevisto. Me chama no WhatsApp para marcarmos outro dia?';

const SEL = {
  sheet: '[role="dialog"] .overflow-y-auto',
  reschedule: '[data-action="reschedule"]',
  time: '[role="dialog"] input[type="time"]',
  rescheduleWhatsapp: '[data-action="reschedule-whatsapp"]',
  cancel: '[data-action="cancel"]',
  reason: '[role="dialog"] textarea',
  rejectWhatsapp: '[data-action="reject-whatsapp"]',
  close: '[data-action="success-close"]',
};

const noop = () => {};

export function RescheduleCancelScene({ runId, root, tap, caption, onEnd }: SceneProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const day = tomorrowInSaoPaulo();
  const today = todayInSaoPaulo();
  const labels = dayLabels(day);
  const start = () => [
    exampleAppointment(ANA, day, '10:00', 90, 'Ana Souza', 'Clássico Fio a Fio', 120, 'confirmed'),
    exampleAppointment(JULIANA, day, '14:00', 120, 'Juliana Alves', 'Volume Brasileiro', 150, 'confirmed'),
  ];

  const [appts, setAppts] = useState<AgendaAppointment[]>(start);
  const [openId, setOpenId] = useState<string | null>(null);
  const [panel, setPanel] = useState<DetailPanel>('none');
  const [newTime, setNewTime] = useState('10:00');
  const [rescheduling, setRescheduling] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState<ReturnType<typeof buildSuccessSummary> | null>(null);

  const open = appts.find((a) => a.id === openId) ?? null;

  useEffect(() => {
    const first = start();
    setAppts(first);
    setOpenId(null);
    setPanel('none');
    setNewTime('10:00');
    setRescheduling(false);
    setCancelOpen(false);
    setReason('');
    setBusy(false);
    setSuccess(null);
    if (scrollRef.current) scrollRef.current.scrollTop = 0;

    const timers: ReturnType<typeof setTimeout>[] = [];
    // Mesmo ritmo aprovado nos outros tutoriais (PACE 1,4).
    const PACE = 1.4;
    const at = (ms: number, run: () => void) => timers.push(setTimeout(run, ms * PACE));
    const card = (name: string) =>
      Array.from(root()?.querySelectorAll<HTMLElement>('[role="button"], button') ?? []).find((el) => el.textContent?.includes(name)) ?? null;
    const cardSel = (id: string) => `[data-tut-appt="${id}"]`;
    // O cartão da linha do dia não tem seletor próprio: marca o do nome.
    const markCard = (id: string, name: string) => {
      const el = card(name);
      if (el) el.setAttribute('data-tut-appt', id);
      else console.warn(`[tutorial] não achei o horário de ${name} na linha do dia — o roteiro precisa de ajuste.`);
    };
    const glow = (el: Element | null | undefined) => {
      root()?.querySelectorAll('.tut-glow').forEach((g) => g.classList.remove('tut-glow'));
      el?.classList.add('tut-glow');
    };

    at(0, () => caption('A cliente pediu para mudar o horário ou desmarcar? Você resolve pela Agenda.'));

    // 1. Abrir o horário.
    at(1300, () => caption('Toque no horário da cliente.', 1));
    at(2000, () => markCard(ANA, 'Ana Souza'));
    at(2200, () => tap(cardSel(ANA)));
    at(2500, () => setOpenId(ANA));

    // 2. Remarcar.
    at(3600, () => caption('Para mudar o horário, toque em “Remarcar”.', 2));
    at(4400, () => tap(SEL.reschedule));
    at(4700, () => setPanel('reschedule'));
    at(5000, () => scrollToChild(root()?.querySelector<HTMLElement>(SEL.sheet) ?? null, SEL.rescheduleWhatsapp, 560));

    // 3. Novo horário.
    at(6000, () => caption('Escolha o novo dia e horário.', 3));
    at(6800, () => tap(SEL.time));
    at(7200, () => setNewTime(NEW_TIME));

    // 4. Remarcar avisando.
    at(8200, () => caption('Toque em “Remarcar e avisar no WhatsApp”. A mensagem vai pronta para a cliente.', 4));
    at(9200, () => tap(SEL.rescheduleWhatsapp));
    at(9500, () => setRescheduling(true));
    at(10600, () => {
      setRescheduling(false);
      setOpenId(null);
      setPanel('none');
      setSuccess({
        title: 'Agendamento Remarcado!',
        rows: [
          { label: 'Cliente', value: 'Ana Souza' },
          { label: 'Procedimento(s)', value: 'Clássico Fio a Fio' },
          {
            label: 'Novo dia',
            value: localDateTimeToUTC(day, NEW_TIME).toLocaleDateString('pt-BR', {
              day: '2-digit',
              month: 'long',
              year: 'numeric',
              timeZone: 'America/Sao_Paulo',
            }),
          },
          { label: 'Novo horário', value: NEW_TIME },
        ],
      });
    });
    at(11800, () => tap(SEL.close));
    at(12100, () => {
      setSuccess(null);
      setAppts((list) => list.map((a) => (a.id === ANA ? exampleAppointment(ANA, day, NEW_TIME, 90, 'Ana Souza', 'Clássico Fio a Fio', 120, 'confirmed') : a)));
    });
    at(12400, () => {
      glow(card('Ana Souza'));
      caption('O horário muda na agenda, e o link da cliente já mostra o novo.', 4);
    });

    // 5. Cancelar.
    at(14600, () => caption('Para desmarcar, abra o horário e toque em “Cancelar”.', 5));
    at(15300, () => {
      glow(null);
      markCard(JULIANA, 'Juliana Alves');
    });
    at(15500, () => tap(cardSel(JULIANA)));
    at(15800, () => setOpenId(JULIANA));
    at(17000, () => tap(SEL.cancel));
    at(17300, () => setCancelOpen(true));

    // 6. Motivo e aviso.
    at(18300, () => caption('Escreva o motivo, se quiser, e toque em “Cancelar e avisar no WhatsApp”.', 6));
    at(19100, () => tap(SEL.reason));
    const words = REASON.split(' ');
    words.forEach((_, i) => at(19400 + i * 140, () => setReason(words.slice(0, i + 1).join(' '))));
    const afterTyping = 19400 + words.length * 140 + 700;
    at(afterTyping, () => tap(SEL.rejectWhatsapp));
    at(afterTyping + 300, () => setBusy(true));
    at(afterTyping + 1300, () => {
      setBusy(false);
      setCancelOpen(false);
      setOpenId(null);
      setSuccess(buildSuccessSummary(first[1], 'Agendamento Cancelado'));
    });
    at(afterTyping + 2500, () => tap(SEL.close));
    at(afterTyping + 2800, () => {
      setSuccess(null);
      setAppts((list) =>
        list.map((a) =>
          a.id === JULIANA
            ? { ...a, status: 'canceled', canceled_by: 'professional', canceled_at: new Date().toISOString(), cancel_reason: REASON }
            : a
        )
      );
    });
    at(afterTyping + 3100, () => {
      glow(card('Juliana Alves'));
      caption('Prontinho! Ela vai para “Cancelado neste dia” e o horário fica livre.', 'fim');
    });
    at(afterTyping + 7600, onEnd);

    return () => timers.forEach(clearTimeout);
    // `tap`, `root`, `caption` e `onEnd` são estáveis (useCallback no player).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runId]);

  return (
    <div ref={scrollRef} className="tut-scroll bg-cream text-ink font-body-pro">
      <header className="sticky top-0 z-20 h-[60px] bg-surface border-b border-linen flex items-center justify-center relative px-4">
        <h1 className="font-serif-pro font-semibold text-2xl text-ink leading-tight">Agenda</h1>
        <Calendar className="absolute right-4 w-5 h-5 text-ink-soft" />
      </header>
      <main className="px-5 pt-6 pb-6 flex flex-col gap-5">
        <GradientHeader showSparkles={false}>
          <div className="min-w-0">
            <h2 className="font-serif-pro font-bold text-2xl leading-tight">{labels.weekday}</h2>
            <p className="text-[15px] text-white/80 mt-0.5 truncate">Amanhã · {labels.date}</p>
          </div>
        </GradientHeader>

        <div className="flex flex-col gap-4">
          <PendingPanel appointments={[]} open={false} onToggle={noop} onApprove={noop} onReject={noop} prizeClientIds={[]} />
          <DayTimeline
            dateStr={day}
            todayStr={today}
            appointments={appts}
            businessHours={ALL_DAYS}
            scheduleBlocks={[]}
            onSlotClick={noop}
            onBlockClick={noop}
            onAppointmentClick={noop}
            onApprove={noop}
          />
        </div>
      </main>

      {open && (
        <AppointmentDetailView
          appointment={open}
          clientHref="#"
          sheetHref={null}
          sheet={null}
          busy={busy}
          onClose={noop}
          onApprove={noop}
          onReject={noop}
          onCancelConfirmed={noop}
          onComplete={noop}
          onNoShow={noop}
          onUndo={noop}
          panel={panel}
          amountText=""
          newDate={day}
          newTime={newTime}
          rescheduleConfirm={null}
          rescheduleError={null}
          rescheduling={rescheduling}
          onPanelChange={noop}
          onAmountChange={noop}
          onNewDateChange={noop}
          onNewTimeChange={noop}
          onSubmitReschedule={noop}
        />
      )}
      {cancelOpen && open && (
        <RejectModalView appointment={open} mode="cancel" busy={busy} onClose={noop} onConfirm={noop} motivo={reason} onMotivoChange={noop} />
      )}
      {success && <SuccessModal {...success} onClose={noop} />}
    </div>
  );
}
