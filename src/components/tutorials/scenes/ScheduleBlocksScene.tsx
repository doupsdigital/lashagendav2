'use client';

import React, { useEffect, useRef, useState } from 'react';
import { CalendarX, Clock, Link2, PauseCircle, Settings, SlidersHorizontal, Store } from 'lucide-react';
import { SectionCard } from '@/components/app-shell/SectionCard';
import { ScheduleBlocksView } from '@/components/config/ScheduleBlocksManager';
import { findBlockProblem, todayDateKey } from '@/lib/scheduling/schedule-blocks';
import type { ScheduleBlockConfigRow } from '@/lib/scheduling/config-service';
import type { SceneProps } from '../TutorialPlayer';
import { scrollToChild } from './scroll';

/** Tutorial "Bloqueios e folgas" (2026-12-21) — com os componentes REAIS da
 *  aba Config (`SectionCard` e a tela dos bloqueios, `ScheduleBlocksView`, a
 *  mesma que o `ScheduleBlocksManager` usa), na ordem do app de verdade:
 *
 *    Config → abre "Bloqueios e folgas" → "Novo bloqueio" → escolhe o dia
 *    (o "Até" acompanha) → desmarca "Dia inteiro" → 14:00 às 18:00 → motivo
 *    → "Criar bloqueio" (Criando… → aparece na lista, em destaque).
 *
 *  O dia é sempre daqui a 9 dias, para a data nunca ficar no passado. O
 *  cabeçalho "Configurações" é desenhado aqui (como no tutorial dos
 *  horários). Seletor que deixar de existir avisa no console (PLAYBOOK_IA.md,
 *  seção 4). */

const BLOCK_ID = 'tut-bloqueio';
const REASON = 'Curso';

const SEL = {
  header: '[data-tour="bloqueios-header"]',
  newBlock: '[data-action="new-block"]',
  startDate: 'form input[type="date"]',
  allDay: '[data-action="all-day"]',
  startTime: '[aria-label="Bloquear a partir de"]',
  endTime: '[aria-label="Bloquear até"]',
  reason: 'form input[type="text"]',
  create: '[data-action="create-block"]',
  block: `[data-block-id="${BLOCK_ID}"]`,
};

function addDays(dateKey: string, days: number): string {
  const d = new Date(`${dateKey}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const noop = () => {};

export function ScheduleBlocksScene({ runId, root, tap, caption, onEnd }: SceneProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const today = todayDateKey();
  const day = addDays(today, 9);

  const [open, setOpen] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [allDay, setAllDay] = useState(true);
  const [startTime, setStartTime] = useState('12:00');
  const [endTime, setEndTime] = useState('13:00');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [blocks, setBlocks] = useState<ScheduleBlockConfigRow[]>([]);

  const problem = startDate
    ? findBlockProblem({ start_date: startDate, end_date: endDate || startDate, all_day: allDay, start_time: startTime, end_time: endTime })
    : null;

  useEffect(() => {
    setOpen(false);
    setShowForm(false);
    setStartDate('');
    setEndDate('');
    setAllDay(true);
    setStartTime('12:00');
    setEndTime('13:00');
    setReason('');
    setSubmitting(false);
    setBlocks([]);
    if (scrollRef.current) scrollRef.current.scrollTop = 0;

    const timers: ReturnType<typeof setTimeout>[] = [];
    // Mesmo ritmo aprovado nos outros tutoriais (PACE 1,4).
    const PACE = 1.4;
    const at = (ms: number, run: () => void) => timers.push(setTimeout(run, ms * PACE));
    const scene = () => scrollRef.current;

    at(0, () => caption('Esta é a tela Config, no menu de baixo.'));

    // 1. Abrir "Bloqueios e folgas".
    at(1200, () => caption('Toque em “Bloqueios e folgas”.', 1));
    at(2000, () => scrollToChild(scene(), SEL.header, 140));
    at(3400, () => tap(SEL.header));
    at(3800, () => setOpen(true));
    // Sobe o cartão aberto para o topo (logo abaixo do cabeçalho), para o
    // formulário inteiro caber na tela (2026-12-21, pedido da dona: a parte
    // de baixo ficava escondida).
    at(4300, () => scrollToChild(scene(), SEL.header, 72));

    // 2. Novo bloqueio.
    at(4800, () => caption('Toque em “Novo bloqueio”.', 2));
    at(5600, () => tap(SEL.newBlock));
    at(6000, () => setShowForm(true));

    // 3. O dia (o "Até" acompanha sozinho, como no app).
    at(7000, () => caption('Escolha o dia em “De”. O “Até” acompanha sozinho.', 3));
    at(7800, () => tap(SEL.startDate));
    at(8300, () => {
      setStartDate(day);
      setEndDate(day);
    });

    // 4. Só algumas horas: desmarca "Dia inteiro".
    at(9300, () => caption('Para bloquear só algumas horas, desmarque “Dia inteiro”.', 4));
    at(10100, () => tap(SEL.allDay));
    at(10400, () => setAllDay(false));

    // 5. O horário.
    at(11400, () => caption('Escolha o horário: aqui, das 14h às 18h.', 5));
    at(12100, () => tap(SEL.startTime));
    at(12500, () => setStartTime('14:00'));
    at(13200, () => tap(SEL.endTime));
    at(13600, () => setEndTime('18:00'));

    // 6. Motivo (opcional, só ela vê).
    at(14600, () => caption('Escreva o motivo, se quiser. Só você vê.', 6));
    at(15300, () => tap(SEL.reason));
    for (let i = 1; i <= REASON.length; i += 1) {
      at(15600 + i * 130, () => setReason(REASON.slice(0, i)));
    }

    // 7. Criar: some o formulário e o bloqueio entra na lista, em destaque.
    at(16800, () => caption('Toque em “Criar bloqueio”.', 7));
    at(18900, () => tap(SEL.create));
    at(19200, () => setSubmitting(true));
    at(20400, () => {
      setSubmitting(false);
      setShowForm(false);
      setBlocks([
        {
          id: BLOCK_ID,
          start_date: day,
          end_date: day,
          all_day: false,
          start_time: '14:00:00',
          end_time: '18:00:00',
          reason: REASON,
        } as ScheduleBlockConfigRow,
      ]);
    });
    at(20800, () => {
      root()?.querySelector(SEL.block)?.classList.add('tut-glow');
      caption('Prontinho! Nesse horário a cliente não consegue agendar.', 'fim');
    });
    at(25500, onEnd);

    return () => timers.forEach(clearTimeout);
    // `tap`, `root`, `caption` e `onEnd` são estáveis (useCallback no player).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runId]);

  return (
    <div ref={scrollRef} className="tut-scroll bg-cream text-ink font-body-pro">
      <header className="sticky top-0 z-20 h-[60px] bg-surface border-b border-linen flex items-center justify-center relative px-4">
        <h1 className="font-serif-pro font-semibold text-2xl text-ink leading-tight">Configurações</h1>
        <Settings className="absolute right-4 w-5 h-5 text-ink-soft" />
      </header>
      <main className="px-5 pt-6 pb-6 flex flex-col gap-5">
        <SectionCard icon={Store} title="Meu negócio" isOpen={false} onToggle={noop}>
          {null}
        </SectionCard>
        <SectionCard icon={Link2} title="Meu link" isOpen={false} onToggle={noop}>
          {null}
        </SectionCard>
        <SectionCard icon={SlidersHorizontal} title="Regras de agendamento" isOpen={false} onToggle={noop}>
          {null}
        </SectionCard>
        <SectionCard icon={Clock} title="Horários de atendimento" isOpen={false} onToggle={noop}>
          {null}
        </SectionCard>
        <SectionCard icon={CalendarX} title="Bloqueios e folgas" isOpen={open} onToggle={noop} dataTour="bloqueios-header">
          <ScheduleBlocksView
            today={today}
            currentYear={today.slice(0, 4)}
            upcoming={blocks}
            showForm={showForm}
            startDate={startDate}
            endDate={endDate}
            allDay={allDay}
            startTime={startTime}
            endTime={endTime}
            reason={reason}
            submitting={submitting}
            confirmingId={null}
            deletingId={null}
            error={null}
            warning={null}
            problem={problem}
            endBeforeToday={false}
            onOpenForm={noop}
            onStartChange={noop}
            onEndChange={noop}
            onAllDayChange={noop}
            onStartTimeChange={noop}
            onEndTimeChange={noop}
            onReasonChange={noop}
            onCancel={noop}
            onSubmit={noop}
            onDismissWarning={noop}
            onAskDelete={noop}
            onCancelDelete={noop}
            onDelete={noop}
          />
        </SectionCard>
        <SectionCard icon={PauseCircle} title="Desligar Agenda" isOpen={false} onToggle={noop}>
          {null}
        </SectionCard>
      </main>
    </div>
  );
}
