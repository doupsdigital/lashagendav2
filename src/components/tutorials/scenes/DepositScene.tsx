'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Calendar, CalendarX, Clock, Gift, Link2, Settings, SlidersHorizontal, Store, Wallet } from 'lucide-react';
import { SectionCard } from '@/components/app-shell/SectionCard';
import { GradientHeader } from '@/components/app-shell/GradientHeader';
import { DepositForm, type DepositFormState } from '@/components/config/DepositSection';
import { PendingPanel } from '@/components/agenda/PendingPanel';
import { DayTimeline } from '@/components/agenda/DayTimeline';
import { ApproveModal } from '@/components/agenda/ApproveModal';
import { SuccessModal, buildSuccessSummary } from '@/components/agenda/SuccessModal';
import type { AgendaAppointment } from '@/lib/scheduling/agenda-service';
import type { SceneProps } from '../TutorialPlayer';
import { scrollToChild } from './scroll';
import { ALL_DAYS, dayLabels, exampleAppointment, todayInSaoPaulo, tomorrowInSaoPaulo } from './agenda-examples';

/** Tutorial Pro "Sinal contra falta" (2026-12-21) — com as telas REAIS
 *  (`SectionCard` e `DepositForm` — a mesma do `DepositSection` — e, na
 *  Agenda, `PendingPanel`, `DayTimeline`, `ApproveModal` e `SuccessModal`),
 *  na ordem do app:
 *
 *    Config → "Sinal contra falta" → ligar → valor → chave Pix → prazo →
 *    "Salvar sinal"; Agenda: pedido "💰 Aguardando sinal" → "Sinal recebido"
 *    → "Sinal recebido e avisar no WhatsApp" → "Agendamento Confirmado!" →
 *    o horário fica confirmado.
 *
 *  O dia da Agenda é sempre amanhã. Os cabeçalhos ("Configurações",
 *  "Agenda") são desenhados aqui. Seletor que deixar de existir avisa no
 *  console (PLAYBOOK_IA.md, seção 4). */

const START: DepositFormState = { enabled: false, amount: '', pixKey: '', deadlineHours: 2 };
const AMOUNT = '30,00';
const PIX = '(11) 99999-9999';
const PENDING_ID = 'tut-sinal';

const SEL = {
  header: '[data-tour="sinal-header"]',
  toggle: '[data-action="deposit-switch"]',
  amount: '[data-field="amount"]',
  pix: '[data-field="pixKey"]',
  deadline: '[data-value="6"]',
  save: '[data-action="save-deposit"]',
  approve: '[data-action="approve"]',
  approveWhatsapp: '[data-action="approve-whatsapp"]',
  close: '[data-action="success-close"]',
};

const noop = () => {};

export function DepositScene({ runId, root, tap, caption, onEnd }: SceneProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const day = tomorrowInSaoPaulo();
  const today = todayInSaoPaulo();
  const labels = dayLabels(day);
  const start = () => {
    const pending: AgendaAppointment = {
      ...exampleAppointment(PENDING_ID, day, '14:00', 120, 'Juliana Alves', 'Volume Brasileiro', 150, 'pending'),
      deposit_amount: 30,
      deposit_paid_at: null,
    };
    return {
      pending: [pending],
      dayAppts: [exampleAppointment('tut-ana', day, '10:00', 90, 'Ana Souza', 'Clássico Fio a Fio', 120, 'confirmed'), pending],
    };
  };

  const [screen, setScreen] = useState<'config' | 'agenda'>('config');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<DepositFormState>(START);
  const [save, setSave] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [pending, setPending] = useState<AgendaAppointment[]>(() => start().pending);
  const [dayAppts, setDayAppts] = useState<AgendaAppointment[]>(() => start().dayAppts);
  const [approve, setApprove] = useState<AgendaAppointment | null>(null);
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState<ReturnType<typeof buildSuccessSummary> | null>(null);

  useEffect(() => {
    const first = start();
    setScreen('config');
    setOpen(false);
    setForm(START);
    setSave('idle');
    setPending(first.pending);
    setDayAppts(first.dayAppts);
    setApprove(null);
    setBusy(false);
    setSuccess(null);
    if (scrollRef.current) scrollRef.current.scrollTop = 0;

    const timers: ReturnType<typeof setTimeout>[] = [];
    // Mesmo ritmo aprovado nos outros tutoriais (PACE 1,4).
    const PACE = 1.4;
    const at = (ms: number, run: () => void) => timers.push(setTimeout(run, ms * PACE));
    const scene = () => scrollRef.current;
    const set = (patch: Partial<DepositFormState>) => setForm((f) => ({ ...f, ...patch }));
    const glow = (el: Element | null | undefined) => {
      root()?.querySelectorAll('.tut-glow').forEach((g) => g.classList.remove('tut-glow'));
      el?.classList.add('tut-glow');
    };
    const pendingAppt = first.pending[0];

    at(0, () => caption('Com o Pro, você pede um sinal por Pix para garantir o horário e diminuir as faltas.'));

    // 1. Abrir e ligar.
    at(1400, () => caption('Na Config, abra “Sinal contra falta” e ligue.', 1));
    at(2000, () => scrollToChild(scene(), SEL.header, 140));
    at(3200, () => tap(SEL.header));
    at(3500, () => setOpen(true));
    at(4500, () => tap(SEL.toggle));
    at(4800, () => set({ enabled: true }));

    // 2. Valor.
    at(5800, () => caption('Escolha o valor do sinal.', 2));
    at(6400, () => scrollToChild(scene(), SEL.amount, 300));
    at(7400, () => tap(SEL.amount));
    for (let i = 1; i <= AMOUNT.length; i += 1) at(7600 + i * 160, () => set({ amount: AMOUNT.slice(0, i) }));

    // 3. Chave Pix.
    at(9300, () => caption('Coloque a sua chave Pix. A cliente vê logo depois de agendar.', 3));
    at(10000, () => tap(SEL.pix));
    ['(11)', '(11) 99999', PIX].forEach((v, i) => at(10300 + i * 300, () => set({ pixKey: v })));

    // 4. Prazo.
    at(11800, () => caption('Escolha o prazo para ela mandar o comprovante. É só um aviso: quem decide é você.', 4));
    at(12400, () => scrollToChild(scene(), SEL.deadline, 300));
    at(13800, () => tap(SEL.deadline));
    at(14100, () => set({ deadlineHours: 6 }));

    // 5. Salvar.
    at(15100, () => caption('Toque em “Salvar sinal”.', 5));
    at(15700, () => scrollToChild(scene(), SEL.save, 520));
    at(16900, () => tap(SEL.save));
    at(17200, () => setSave('saving'));
    at(18200, () => setSave('saved'));

    // 6. Na Agenda, o pedido aguarda o sinal.
    at(19400, () => caption('Agora, quando a cliente agenda pelo catálogo, o pedido fica aguardando o sinal.', 6));
    at(20000, () => {
      setScreen('agenda');
      if (scene()) scene()!.scrollTop = 0;
    });
    at(20400, () => {
      const row = root()?.querySelector(SEL.approve)?.parentElement?.parentElement;
      if (row) glow(row);
      else console.warn('[tutorial] não achei o pedido aguardando sinal — o roteiro precisa de ajuste.');
    });

    // 7. Sinal recebido.
    at(23000, () => caption('O Pix caiu? Toque em “Sinal recebido” e confirme avisando no WhatsApp.', 7));
    at(23600, () => glow(null));
    at(24000, () => tap(SEL.approve));
    at(24300, () => setApprove(pendingAppt));
    at(25700, () => tap(SEL.approveWhatsapp));
    at(26000, () => setBusy(true));
    at(27000, () => {
      setBusy(false);
      setApprove(null);
      setSuccess(buildSuccessSummary(pendingAppt, 'Agendamento Confirmado!'));
    });
    at(28400, () => tap(SEL.close));
    at(28700, () => {
      setSuccess(null);
      setPending([]);
      setDayAppts((list) =>
        list.map((a) => (a.id === PENDING_ID ? { ...a, status: 'confirmed', deposit_paid_at: new Date().toISOString() } : a))
      );
    });
    at(29100, () => {
      const card = Array.from(root()?.querySelectorAll<HTMLElement>('[role="button"]') ?? []).find((el) =>
        el.textContent?.includes('Juliana Alves')
      );
      if (card) glow(card);
      else console.warn('[tutorial] não achei o horário confirmado na linha do dia — o roteiro precisa de ajuste.');
      caption('Prontinho! Sinal recebido e horário garantido.', 'fim');
    });
    at(33500, onEnd);

    return () => timers.forEach(clearTimeout);
    // `tap`, `root`, `caption` e `onEnd` são estáveis (useCallback no player).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runId]);

  const dirty = save === 'idle' && JSON.stringify(form) !== JSON.stringify(START);

  return (
    <div ref={scrollRef} className="tut-scroll bg-cream text-ink font-body-pro">
      {screen === 'config' ? (
        <>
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
            <SectionCard icon={Wallet} title="Sinal contra falta" isOpen={open} onToggle={noop} dataTour="sinal-header">
              <DepositForm
                form={form}
                hasWhatsapp
                saving={save === 'saving'}
                done={save === 'saved'}
                dirty={dirty}
                error={null}
                onChange={noop}
                onSave={noop}
              />
            </SectionCard>
            <SectionCard icon={Gift} title="Cartão fidelidade" isOpen={false} onToggle={noop}>
              {null}
            </SectionCard>
            <SectionCard icon={Clock} title="Horários de atendimento" isOpen={false} onToggle={noop}>
              {null}
            </SectionCard>
            <SectionCard icon={CalendarX} title="Bloqueios e folgas" isOpen={false} onToggle={noop}>
              {null}
            </SectionCard>
          </main>
        </>
      ) : (
        <div className="tut-fade-in">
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
              <PendingPanel appointments={pending} open onToggle={noop} onApprove={noop} onReject={noop} prizeClientIds={[]} />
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
        </div>
      )}

      {approve && <ApproveModal appointment={approve} busy={busy} onClose={noop} onConfirm={noop} />}
      {success && <SuccessModal {...success} onClose={noop} />}
    </div>
  );
}
