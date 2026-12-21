'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Calendar } from 'lucide-react';
import { GradientHeader } from '@/components/app-shell/GradientHeader';
import { PendingPanel } from '@/components/agenda/PendingPanel';
import { DayTimeline } from '@/components/agenda/DayTimeline';
import { AppointmentDetailView, type DetailPanel } from '@/components/agenda/AppointmentDetailSheet';
import { SuccessModal, buildSuccessSummary } from '@/components/agenda/SuccessModal';
import type { AgendaAppointment } from '@/lib/scheduling/agenda-service';
import type { SceneProps } from '../TutorialPlayer';
import { scrollToChild } from './scroll';
import { ALL_DAYS, dayLabels, exampleAppointment, todayInSaoPaulo } from './agenda-examples';

/** Tutorial "Concluir atendimento ou marcar falta" (2026-12-21) — com os
 *  componentes REAIS da Agenda (`GradientHeader`, `PendingPanel`,
 *  `DayTimeline`, o detalhe do horário `AppointmentDetailView` — a mesma tela
 *  do `AppointmentDetailSheet` — e o `SuccessModal`), na ordem do app:
 *
 *    horário → "Concluir" → valor recebido → "Concluir" → "Agendamento
 *    Concluído!" → horário azul com o valor; outro horário → "Marcar falta"
 *    → "Falta registrada" → vermelho; abrir de novo → "Desfazer".
 *
 *  O dia é hoje, mas a linha do dia recebe `todayStr` vazio: assim o desenho
 *  não muda com a hora em que a pessoa assiste. A barra "Agenda" é
 *  desenhada aqui. Seletor que deixar de existir avisa no console
 *  (PLAYBOOK_IA.md, seção 4). */

const ANA = 'tut-ana';
const JULIANA = 'tut-juliana';

const SEL = {
  sheet: '[role="dialog"] .overflow-y-auto',
  complete: '[data-action="complete"]',
  amount: '#valor-recebido',
  completeSubmit: '[data-action="complete-submit"]',
  noShow: '[data-action="no-show"]',
  undo: '[data-action="undo"]',
  close: '[data-action="success-close"]',
};

const noop = () => {};

export function CompleteNoShowScene({ runId, root, tap, caption, onEnd }: SceneProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const day = todayInSaoPaulo();
  const labels = dayLabels(day);
  const start = () => [
    exampleAppointment(ANA, day, '10:00', 90, 'Ana Souza', 'Clássico Fio a Fio', 120, 'confirmed'),
    exampleAppointment(JULIANA, day, '14:00', 120, 'Juliana Alves', 'Volume Brasileiro', 150, 'confirmed'),
  ];

  const [appts, setAppts] = useState<AgendaAppointment[]>(start);
  const [openId, setOpenId] = useState<string | null>(null);
  const [panel, setPanel] = useState<DetailPanel>('none');
  const [amountText, setAmountText] = useState('120');
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState<ReturnType<typeof buildSuccessSummary> | null>(null);

  const open = appts.find((a) => a.id === openId) ?? null;

  useEffect(() => {
    const first = start();
    setAppts(first);
    setOpenId(null);
    setPanel('none');
    setAmountText('120');
    setBusy(false);
    setSuccess(null);
    if (scrollRef.current) scrollRef.current.scrollTop = 0;

    const timers: ReturnType<typeof setTimeout>[] = [];
    // Mesmo ritmo aprovado nos outros tutoriais (PACE 1,4).
    const PACE = 1.4;
    const at = (ms: number, run: () => void) => timers.push(setTimeout(run, ms * PACE));
    const setStatus = (id: string, status: AgendaAppointment['status'], amount: number | null = null) =>
      setAppts((list) => list.map((a) => (a.id === id ? { ...a, status, amount_received: amount } : a)));
    const card = (name: string) =>
      Array.from(root()?.querySelectorAll<HTMLElement>('[role="button"]') ?? []).find((el) => el.textContent?.includes(name)) ?? null;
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

    at(0, () => caption('Terminou o atendimento ou a cliente não veio? Marque na Agenda.'));

    // 1. Abrir o horário.
    at(1300, () => caption('Toque no horário da cliente.', 1));
    at(2000, () => markCard(ANA, 'Ana Souza'));
    at(2200, () => tap(cardSel(ANA)));
    at(2500, () => setOpenId(ANA));

    // 2. Concluir.
    at(3600, () => caption('Ela veio? Toque em “Concluir”.', 2));
    at(4400, () => tap(SEL.complete));
    at(4700, () => setPanel('complete'));
    at(5000, () => scrollToChild(root()?.querySelector<HTMLElement>(SEL.sheet) ?? null, SEL.completeSubmit, 560));

    // 3. Valor recebido.
    at(6000, () => caption('Confira o valor recebido. Deu desconto? É só mudar.', 3));
    at(6800, () => tap(SEL.amount));
    at(7100, () => setAmountText(''));
    at(7400, () => setAmountText('1'));
    at(7600, () => setAmountText('11'));
    at(7800, () => setAmountText('110'));

    // 4. Salvar.
    at(8800, () => caption('Toque em “Concluir” para salvar.', 4));
    at(9500, () => tap(SEL.completeSubmit));
    at(9800, () => setBusy(true));
    at(10800, () => {
      setBusy(false);
      setOpenId(null);
      setPanel('none');
      setSuccess(buildSuccessSummary(first[0], 'Agendamento Concluído!'));
    });
    at(12000, () => tap(SEL.close));
    at(12300, () => {
      setSuccess(null);
      setStatus(ANA, 'completed', 110);
    });
    at(12600, () => {
      glow(card('Ana Souza'));
      caption('Pronto: o horário fica concluído, com o valor que você recebeu.', 4);
    });

    // 5. Falta.
    at(14800, () => caption('A cliente não veio? Abra o horário dela e toque em “Marcar falta”.', 5));
    at(15600, () => {
      glow(null);
      markCard(JULIANA, 'Juliana Alves');
    });
    at(15800, () => tap(cardSel(JULIANA)));
    at(16100, () => setOpenId(JULIANA));
    at(17400, () => tap(SEL.noShow));
    at(17700, () => setBusy(true));
    at(18400, () => {
      setBusy(false);
      setOpenId(null);
      setSuccess(buildSuccessSummary(first[1], 'Falta registrada'));
    });
    at(19600, () => tap(SEL.close));
    at(19900, () => {
      setSuccess(null);
      setStatus(JULIANA, 'no_show');
    });
    at(20200, () => {
      glow(card('Juliana Alves'));
      caption('A falta fica marcada no horário e no histórico da cliente.', 5);
    });

    // 6. Desfazer um engano.
    at(22400, () => caption('Marcou errado? Abra o horário e toque em “Desfazer”.', 6));
    at(23100, () => {
      glow(null);
      markCard(JULIANA, 'Juliana Alves');
    });
    at(23300, () => tap(cardSel(JULIANA)));
    at(23600, () => setOpenId(JULIANA));
    at(24200, () => glow(root()?.querySelector(SEL.undo)));
    at(25400, () => tap(SEL.undo));
    at(25700, () => {
      setOpenId(null);
      setStatus(JULIANA, 'confirmed');
    });
    at(26000, () => {
      glow(card('Juliana Alves'));
      caption('Prontinho! O horário voltou a ficar confirmado.', 'fim');
    });
    at(30500, onEnd);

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
            <p className="text-[15px] text-white/80 mt-0.5 truncate">Hoje · {labels.date}</p>
          </div>
        </GradientHeader>

        <div className="flex flex-col gap-4">
          <PendingPanel appointments={[]} open={false} onToggle={noop} onApprove={noop} onReject={noop} prizeClientIds={[]} />
          <DayTimeline
            dateStr={day}
            todayStr=""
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
          amountText={amountText}
          newDate={day}
          newTime="10:00"
          rescheduleConfirm={null}
          rescheduleError={null}
          rescheduling={false}
          onPanelChange={noop}
          onAmountChange={noop}
          onNewDateChange={noop}
          onNewTimeChange={noop}
          onSubmitReschedule={noop}
        />
      )}
      {success && <SuccessModal {...success} onClose={noop} />}
    </div>
  );
}
