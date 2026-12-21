'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, CalendarPlus, ChevronDown, Lock } from 'lucide-react';
import { GradientHeader } from '@/components/app-shell/GradientHeader';
import { PendingPanel } from '@/components/agenda/PendingPanel';
import { DayTimeline } from '@/components/agenda/DayTimeline';
import { ManualBookingView, summarizeBooking, type BookingLine } from '@/components/agenda/ManualBookingForm';
import { SuccessModal, type SuccessModalRow } from '@/components/agenda/SuccessModal';
import { formatPhoneBR } from '@/lib/format';
import type { AgendaAppointment, ManualBookingService } from '@/lib/scheduling/agenda-service';
import type { SceneProps } from '../TutorialPlayer';
import { scrollToChild } from './scroll';
import { ALL_DAYS, dayLabels, exampleAppointment, todayInSaoPaulo, tomorrowInSaoPaulo } from './agenda-examples';

/** Tutorial "Agendar uma cliente" (2026-12-21) — com os componentes REAIS da
 *  Agenda (`GradientHeader`, `PendingPanel`, `DayTimeline`, o "Novo
 *  agendamento" `ManualBookingView` — a mesma tela do `ManualBookingForm` — e
 *  o `SuccessModal`), na ordem do app de verdade:
 *
 *    "Novo" → busca pelo nome (não acha) → "Cadastrar cliente nova" → nome e
 *    WhatsApp → serviço → horário (Termina às…) → "Criar agendamento" →
 *    "Agendamento Criado!" → "Concluir e Fechar" → o horário entra no dia.
 *
 *  O dia é sempre amanhã. A barra "Agenda" e os botões Novo/Trancar/Dia são
 *  desenhados aqui (os de verdade ficam dentro do `AgendaClient`, ligados à
 *  navegação). Seletor que deixar de existir avisa no console
 *  (PLAYBOOK_IA.md, seção 4). */

const SERVICES: ManualBookingService[] = [
  { id: 's1', title: 'Volume Brasileiro', price: 'R$ 150', price_value: 150, price_from: false, duration_minutes: 120, variations: [] },
  { id: 's2', title: 'Clássico Fio a Fio', price: 'R$ 120', price_value: 120, price_from: false, duration_minutes: 90, variations: [] },
  { id: 's3', title: 'Volume Russo', price: 'R$ 190', price_value: 190, price_from: false, duration_minutes: 120, variations: [] },
  { id: 's4', title: 'Lash Lifting', price: 'R$ 120', price_value: 120, price_from: false, duration_minutes: 60, variations: [] },
];
const FIRST_NAME = 'Mariana';
const FULL_NAME = 'Mariana Costa';
const PHONE = '11987654321';
const NEW_ID = 'tut-manual';

const SEL = {
  newBtn: '[data-tut="agenda-new"]',
  search: 'input[placeholder="Digite o nome ou o WhatsApp"]',
  newClient: '[data-action="new-client"]',
  name: 'input[placeholder="Nome da cliente"]',
  phone: 'form input[type="tel"]',
  service: 'form select',
  form: '[role="dialog"] form',
  time: 'form input[type="time"]',
  create: '[data-action="create-booking"]',
  close: '[data-action="success-close"]',
};

const noop = () => {};

export function ManualBookingScene({ runId, root, tap, caption, onEnd }: SceneProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const day = tomorrowInSaoPaulo();
  const today = todayInSaoPaulo();
  const labels = dayLabels(day);
  const base = () => [exampleAppointment('tut-ana', day, '10:00', 90, 'Ana Souza', 'Clássico Fio a Fio', 120, 'confirmed')];

  const [form, setForm] = useState(false);
  const [clientMode, setClientMode] = useState<'search' | 'selected' | 'new'>('search');
  const [query, setQuery] = useState('');
  const [newName, setNewName] = useState('');
  const [newWhatsapp, setNewWhatsapp] = useState('');
  const [lines, setLines] = useState<BookingLine[]>([{ key: 1, serviceId: 's1', variationId: '' }]);
  const [time, setTime] = useState('09:00');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<{ title: string; rows: SuccessModalRow[] } | null>(null);
  const [dayAppts, setDayAppts] = useState<AgendaAppointment[]>(base);

  const summary = useMemo(() => summarizeBooking(SERVICES, lines, time), [lines, time]);

  useEffect(() => {
    setForm(false);
    setClientMode('search');
    setQuery('');
    setNewName('');
    setNewWhatsapp('');
    setLines([{ key: 1, serviceId: 's1', variationId: '' }]);
    setTime('09:00');
    setSubmitting(false);
    setSuccess(null);
    setDayAppts(base());
    if (scrollRef.current) scrollRef.current.scrollTop = 0;

    const timers: ReturnType<typeof setTimeout>[] = [];
    // Mesmo ritmo aprovado nos outros tutoriais (PACE 1,4).
    const PACE = 1.4;
    const at = (ms: number, run: () => void) => timers.push(setTimeout(run, ms * PACE));
    const formEl = () => root()?.querySelector<HTMLElement>(SEL.form) ?? null;
    const type = (from: number, step: number, text: string, set: (v: string) => void, prefix = '') => {
      for (let i = 1; i <= text.length; i += 1) at(from + i * step, () => set(prefix + text.slice(0, i)));
    };

    at(0, () => caption('Cliente marcou pelo WhatsApp ou no estúdio? Você mesma coloca na Agenda.'));

    // 1. "Novo".
    at(1300, () => caption('Na Agenda, toque em “Novo”.', 1));
    at(2200, () => tap(SEL.newBtn));
    at(2600, () => setForm(true));

    // 2. Busca pelo nome; não achou → cliente nova.
    at(3600, () => caption('Digite o nome da cliente. Se ela for nova, toque em “Cadastrar cliente nova”.', 2));
    at(4300, () => tap(SEL.search));
    type(4500, 120, FIRST_NAME, setQuery);
    at(6800, () => tap(SEL.newClient));
    at(7100, () => {
      setNewName(FIRST_NAME);
      setClientMode('new');
    });

    // 3. Nome completo e WhatsApp.
    at(8100, () => caption('Complete o nome e coloque o WhatsApp dela.', 3));
    at(8800, () => tap(SEL.name));
    type(9000, 120, FULL_NAME.slice(FIRST_NAME.length), setNewName, FIRST_NAME);
    at(10200, () => tap(SEL.phone));
    type(10400, 90, PHONE, (v) => setNewWhatsapp(formatPhoneBR(v)));

    // 4. Serviço.
    at(12300, () => caption('Escolha o serviço.', 4));
    at(13000, () => tap(SEL.service));
    at(13400, () => setLines([{ key: 1, serviceId: 's3', variationId: '' }]));

    // 5. Dia e horário.
    at(14400, () => caption('Escolha o dia e o horário.', 5));
    at(15000, () => scrollToChild(formEl(), SEL.time, 260));
    at(16200, () => tap(SEL.time));
    at(16600, () => setTime('14:00'));

    // 6. Criar.
    at(17600, () => caption('Toque em “Criar agendamento”.', 6));
    at(18200, () => scrollToChild(formEl(), SEL.create, 420));
    at(19300, () => tap(SEL.create));
    at(19600, () => setSubmitting(true));
    at(20800, () => {
      setSubmitting(false);
      setForm(false);
      const dateLabel = new Date(`${day}T12:00:00Z`).toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
        timeZone: 'America/Sao_Paulo',
      });
      setSuccess({
        title: 'Agendamento Criado!',
        rows: [
          { label: 'Cliente', value: FULL_NAME },
          { label: 'Procedimento(s)', value: 'Volume Russo' },
          { label: 'Data', value: dateLabel },
          { label: 'Horário', value: '14:00 às 16:00' },
        ],
      });
    });

    // 7. Fechar: o horário entra no dia, em destaque.
    at(22000, () => caption('Toque em “Concluir e Fechar”.', 7));
    at(22800, () => tap(SEL.close));
    at(23100, () => {
      setSuccess(null);
      setDayAppts((list) => [...list, exampleAppointment(NEW_ID, day, '14:00', 120, FULL_NAME, 'Volume Russo', 190, 'confirmed')]);
    });
    at(23500, () => {
      const card = Array.from(root()?.querySelectorAll<HTMLElement>('[role="button"]') ?? []).find((el) =>
        el.textContent?.includes(FULL_NAME)
      );
      if (card) card.classList.add('tut-glow');
      else console.warn('[tutorial] não achei o horário novo na linha do dia — o roteiro precisa de ajuste.');
      caption('Prontinho! O horário já está na sua agenda.', 'fim');
    });
    at(28000, onEnd);

    return () => timers.forEach(clearTimeout);
    // `tap`, `root`, `caption` e `onEnd` são estáveis (useCallback no player).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runId]);

  const pill =
    'flex-1 flex items-center justify-center gap-1.5 px-3 py-3 bg-rose-600 text-white rounded-full text-[15px] font-bold shadow-sm';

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
          <div className="flex items-center gap-2">
            <button type="button" data-tut="agenda-new" className={pill}>
              <CalendarPlus className="w-4 h-4" /> Novo
            </button>
            <button type="button" className={pill}>
              <Lock className="w-4 h-4" /> Trancar
            </button>
            <button type="button" className={pill}>
              Dia <ChevronDown className="w-3.5 h-3.5" />
            </button>
          </div>
          <PendingPanel appointments={[]} open={false} onToggle={noop} onApprove={noop} onReject={noop} prizeClientIds={[]} />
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

      {form && (
        <ManualBookingView
          services={SERVICES}
          clientMode={clientMode}
          query={query}
          hasQuery={query.trim().length > 0}
          results={[]}
          searching={false}
          selectedClient={null}
          newName={newName}
          newWhatsapp={newWhatsapp}
          lines={lines}
          chosen={summary.chosen}
          usedIds={summary.usedIds}
          canAddLine={summary.canAddLine}
          totalLabel={summary.totalLabel}
          totalMinutes={summary.totalMinutes}
          date={day}
          time={time}
          endTime={summary.endTime}
          notes=""
          submitting={submitting}
          error={null}
          needsConfirm={null}
          onClose={noop}
          onSubmit={noop}
          onQueryChange={noop}
          onSelectClient={noop}
          onClearClient={noop}
          onStartNewClient={noop}
          onSearchMode={noop}
          onNewNameChange={noop}
          onNewWhatsappChange={noop}
          updateLine={noop}
          addLine={noop}
          removeLine={noop}
          onDateChange={noop}
          onTimeChange={noop}
          onNotesChange={noop}
          onDismissConfirm={noop}
        />
      )}
      {success && <SuccessModal {...success} onClose={noop} />}
    </div>
  );
}
