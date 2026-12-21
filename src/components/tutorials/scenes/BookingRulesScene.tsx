'use client';

import React, { useEffect, useRef, useState } from 'react';
import { CalendarX, Clock, Link2, PauseCircle, Settings, SlidersHorizontal, Store } from 'lucide-react';
import { SectionCard } from '@/components/app-shell/SectionCard';
import { BookingRulesForm } from '@/components/config/BookingRulesSection';
import type { BookingRules } from '@/lib/studio/booking-rules';
import type { SceneProps } from '../TutorialPlayer';
import { scrollToChild } from './scroll';

/** Tutorial "Regras de agendamento" (2026-12-21) — com os componentes REAIS da
 *  aba Config (`SectionCard` e a tela das regras, `BookingRulesForm`, a mesma
 *  que o `BookingRulesSection` usa), na ordem do app:
 *
 *    Config → abre "Regras de agendamento" → como os agendamentos entram →
 *    antecedência → até quantos dias à frente → prazo para cancelar →
 *    mensagem depois de agendar → "Salvar regras" (Salvando… → ✓ Salvo).
 *
 *  O cabeçalho "Configurações" é desenhado aqui (o de verdade depende do app
 *  instalado/notificações). Seletor que deixar de existir avisa no console
 *  (PLAYBOOK_IA.md, seção 4). */

const START: BookingRules = {
  booking_mode: 'approval',
  whatsapp_button_enabled: true,
  min_notice_minutes: 0,
  booking_window_days: 60,
  cancellation_notice_hours: 0,
  post_booking_message: '',
};
const MESSAGE = 'Chegue 10 minutos antes. Qualquer imprevisto, me chama no WhatsApp.';

const rule = (k: keyof BookingRules) => `[data-rule="${k}"]`;
const SEL = {
  header: '[data-tour="regras-header"]',
  auto: `${rule('booking_mode')} [data-mode="auto"]`,
  notice: `${rule('min_notice_minutes')} [data-value="120"]`,
  window: `${rule('booking_window_days')} [data-value="30"]`,
  cancel: `${rule('cancellation_notice_hours')} [data-value="24"]`,
  message: `${rule('post_booking_message')} textarea`,
  save: '[data-action="save-rules"]',
};

const noop = () => {};

export function BookingRulesScene({ runId, tap, caption, onEnd }: SceneProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<BookingRules>(START);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [savedForm, setSavedForm] = useState<BookingRules>(START);

  const dirty = JSON.stringify(form) !== JSON.stringify(savedForm);

  useEffect(() => {
    setOpen(false);
    setForm(START);
    setSaving(false);
    setDone(false);
    setSavedForm(START);
    if (scrollRef.current) scrollRef.current.scrollTop = 0;

    const timers: ReturnType<typeof setTimeout>[] = [];
    // Mesmo ritmo aprovado nos outros tutoriais (PACE 1,4).
    const PACE = 1.4;
    const at = (ms: number, run: () => void) => timers.push(setTimeout(run, ms * PACE));
    const scene = () => scrollRef.current;
    const set = (patch: Partial<BookingRules>) => setForm((f) => ({ ...f, ...patch }));

    at(0, () => caption('Aqui você decide como as clientes agendam pelo seu catálogo.'));

    // 1. Abrir a seção.
    at(1200, () => caption('Na Config, toque em “Regras de agendamento”.', 1));
    at(2000, () => scrollToChild(scene(), SEL.header, 140));
    at(3000, () => tap(SEL.header));
    at(3300, () => setOpen(true));

    // 2. Como os agendamentos entram.
    at(4300, () => caption('Você confirma cada pedido, ou o horário já fica confirmado sozinho. Escolha um.', 2));
    at(5000, () => scrollToChild(scene(), rule('booking_mode'), 150));
    at(6600, () => tap(SEL.auto));
    at(6900, () => set({ booking_mode: 'auto' }));

    // 3. Antecedência.
    at(7900, () => caption('Antecedência: evita agendamento em cima da hora.', 3));
    at(8500, () => scrollToChild(scene(), rule('min_notice_minutes'), 150));
    at(9900, () => tap(SEL.notice));
    at(10200, () => set({ min_notice_minutes: 120 }));

    // 4. Até quantos dias à frente.
    at(11200, () => caption('Até quantos dias à frente a sua agenda fica aberta.', 4));
    at(11800, () => scrollToChild(scene(), rule('booking_window_days'), 150));
    at(13200, () => tap(SEL.window));
    at(13500, () => set({ booking_window_days: 30 }));

    // 5. Prazo para cancelar.
    at(14500, () => caption('Até quando ela pode cancelar sozinha pelo link. Depois disso, só falando com você.', 5));
    at(15100, () => scrollToChild(scene(), rule('cancellation_notice_hours'), 150));
    at(16700, () => tap(SEL.cancel));
    at(17000, () => set({ cancellation_notice_hours: 24 }));

    // 6. Mensagem depois de agendar.
    at(18000, () => caption('Se quiser, escreva um recado que ela vê logo depois de agendar.', 6));
    at(18600, () => scrollToChild(scene(), rule('post_booking_message'), 150));
    at(19900, () => tap(SEL.message));
    const words = MESSAGE.split(' ');
    words.forEach((_, i) => at(20200 + i * 130, () => set({ post_booking_message: words.slice(0, i + 1).join(' ') })));
    const typed = 20200 + words.length * 130;

    // 7. Salvar.
    at(typed + 900, () => caption('Toque em “Salvar regras”.', 7));
    at(typed + 1500, () => scrollToChild(scene(), SEL.save, 520));
    at(typed + 2800, () => tap(SEL.save));
    at(typed + 3100, () => setSaving(true));
    at(typed + 4100, () => {
      setSaving(false);
      // O que ficou na tela depois dos passos 2 a 6: o botão vira "Salvo".
      setSavedForm({
        ...START,
        booking_mode: 'auto',
        min_notice_minutes: 120,
        booking_window_days: 30,
        cancellation_notice_hours: 24,
        post_booking_message: MESSAGE,
      });
      setDone(true);
    });
    at(typed + 4500, () => caption('Prontinho! O seu catálogo já segue essas regras.', 'fim'));
    at(typed + 9000, onEnd);

    return () => timers.forEach(clearTimeout);
    // `tap`, `caption` e `onEnd` são estáveis (useCallback no player).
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
        <SectionCard icon={SlidersHorizontal} title="Regras de agendamento" isOpen={open} onToggle={noop} dataTour="regras-header">
          <BookingRulesForm form={form} error={null} saving={saving} done={done} dirty={dirty} onChange={noop} onSave={noop} />
        </SectionCard>
        <SectionCard icon={Clock} title="Horários de atendimento" isOpen={false} onToggle={noop}>
          {null}
        </SectionCard>
        <SectionCard icon={CalendarX} title="Bloqueios e folgas" isOpen={false} onToggle={noop}>
          {null}
        </SectionCard>
        <SectionCard icon={PauseCircle} title="Desligar Agenda" isOpen={false} onToggle={noop}>
          {null}
        </SectionCard>
      </main>
    </div>
  );
}
