'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarX, Clock, Link2, PauseCircle, Settings, SlidersHorizontal, Store } from 'lucide-react';
import { SectionCard } from '@/components/app-shell/SectionCard';
import { BusinessHoursForm, type DayState } from '@/components/config/BusinessHoursEditor';
import { findRangeProblem } from '@/lib/scheduling/business-hours';
import type { SceneProps } from '../TutorialPlayer';
import { scrollToChild } from './scroll';

/** Tutorial "Horários de atendimento" (2026-12-21) — com os componentes REAIS
 *  da aba Config (`SectionCard` e a tela dos horários, `BusinessHoursForm`, a
 *  mesma que o `BusinessHoursEditor` usa), na ordem do app de verdade:
 *
 *    Config → abre "Horários de atendimento" → marca o sábado → ajusta o fim
 *    do sábado → "Pausa de almoço" na segunda → "Salvar horários" (Salvando…
 *    → ✓ Salvo).
 *
 *  O cabeçalho "Configurações" é desenhado aqui (o de verdade, `PageTitleBar`,
 *  depende do app instalado/notificações). Seletor que deixar de existir
 *  avisa no console (regra do PLAYBOOK_IA.md, seção 4). */

const day = (open: boolean, ranges: [string, string][] = [['09:00', '18:00']], w = 0): DayState => ({
  open,
  ranges: ranges.map(([start_time, end_time], i) => ({ key: `d${w}-${i}`, start_time, end_time })),
});

// Domingo fechado, segunda a sexta 9h–18h, sábado fechado.
const START: DayState[] = [0, 1, 2, 3, 4, 5, 6].map((w) => day(w >= 1 && w <= 5, undefined, w));
const SAT = 6;
const MON = 1;
const SAT_END = '14:00';

const SEL = {
  header: '[data-tour="horarios-header"]',
  satRow: `[data-weekday="${SAT}"]`,
  satCheck: `[data-weekday="${SAT}"] input[type="checkbox"]`,
  satEnd: '[aria-label="Sábado: fim"]',
  monRow: `[data-weekday="${MON}"]`,
  lunch: `[data-weekday="${MON}"] [data-action="lunch"]`,
  save: '[data-action="save-hours"]',
};

const noop = () => {};

export function BusinessHoursScene({ runId, tap, caption, onEnd }: SceneProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [days, setDays] = useState<DayState[]>(START);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const problems = useMemo(() => days.map((d) => (d.open ? findRangeProblem(d.ranges) : null)), [days]);

  useEffect(() => {
    setOpen(false);
    setDays(START);
    setSaving(false);
    setSaved(false);
    if (scrollRef.current) scrollRef.current.scrollTop = 0;

    const timers: ReturnType<typeof setTimeout>[] = [];
    // Mesmo ritmo aprovado nos tutoriais do catálogo (PACE 1,4).
    const PACE = 1.4;
    const at = (ms: number, run: () => void) => timers.push(setTimeout(run, ms * PACE));
    const scene = () => scrollRef.current;
    const setDay = (w: number, patch: Partial<DayState>) =>
      setDays((list) => list.map((d, i) => (i === w ? { ...d, ...patch } : d)));

    at(0, () => caption('Esta é a tela Config, no menu de baixo.'));

    // 1. Abrir "Horários de atendimento".
    at(1200, () => caption('Toque em “Horários de atendimento”.', 1));
    at(2000, () => scrollToChild(scene(), SEL.header, 140));
    at(3400, () => tap(SEL.header));
    at(3800, () => setOpen(true));

    // 2. Marcar um dia (o sábado).
    at(4800, () => caption('Marque os dias em que você atende. Aqui, o sábado.', 2));
    at(5500, () => scrollToChild(scene(), SEL.satRow, 260));
    at(7000, () => tap(SEL.satCheck));
    at(7300, () => setDay(SAT, { open: true }));

    // 3. Ajustar o horário (o sábado vai até as 14h).
    at(8300, () => caption('Ajuste o horário de início e de fim do dia.', 3));
    at(9000, () => tap(SEL.satEnd));
    at(9600, () => setDay(SAT, { ranges: [{ key: `d${SAT}-0`, start_time: '09:00', end_time: SAT_END }] }));

    // 4. Pausa de almoço na segunda.
    at(10700, () => caption('Quer parar para o almoço? Toque em “Pausa de almoço”.', 4));
    at(11400, () => scrollToChild(scene(), SEL.monRow, 180));
    at(12900, () => tap(SEL.lunch));
    at(13300, () =>
      setDay(MON, {
        ranges: [
          { key: `d${MON}-m`, start_time: '09:00', end_time: '12:00' },
          { key: `d${MON}-t`, start_time: '13:00', end_time: '18:00' },
        ],
      })
    );

    // 5. Salvar.
    at(14400, () => caption('Toque em “Salvar horários”.', 5));
    at(15100, () => scrollToChild(scene(), SEL.save, 520));
    at(16600, () => tap(SEL.save));
    at(16900, () => setSaving(true));
    at(18100, () => {
      setSaving(false);
      setSaved(true);
    });
    at(18600, () => caption('Prontinho! As clientes só conseguem agendar nesses dias e horários.', 'fim'));
    at(23000, onEnd);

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
        <SectionCard icon={SlidersHorizontal} title="Regras de agendamento" isOpen={false} onToggle={noop}>
          {null}
        </SectionCard>
        <SectionCard
          icon={Clock}
          title="Horários de atendimento"
          isOpen={open}
          onToggle={noop}
          dataTour="horarios-header"
        >
          <BusinessHoursForm
            days={days}
            problems={problems}
            error={null}
            saving={saving}
            saved={saved}
            onToggleDay={noop}
            onRangeChange={noop}
            onRemoveRange={noop}
            onAddRange={noop}
            onAddLunch={noop}
            onSave={noop}
          />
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
