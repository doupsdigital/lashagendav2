'use client';

import React, { useEffect, useRef, useState } from 'react';
import { CalendarX, Clock, Gift, Link2, Settings, SlidersHorizontal, Store, Users, Wallet } from 'lucide-react';
import { SectionCard } from '@/components/app-shell/SectionCard';
import { LoyaltyForm, type LoyaltyFormState } from '@/components/config/LoyaltySection';
import { LoyaltyStampCardView } from '@/components/clients/LoyaltyStampCard';
import { loyaltyCard } from '@/lib/clients/loyalty';
import type { SceneProps } from '../TutorialPlayer';
import { scrollToChild } from './scroll';
import { ExampleClientProfile } from './ExampleClientProfile';

/** Tutorial Pro "Cartão fidelidade" (2026-12-21) — com as telas REAIS
 *  (`SectionCard`, `LoyaltyForm` — a mesma do `LoyaltySection` — e
 *  `LoyaltyStampCardView`, a mesma do `LoyaltyStampCard`), na ordem do app:
 *
 *    Config → "Cartão fidelidade" → ligar → meta → prêmio → serviços que
 *    contam → "Salvar cartão fidelidade"; perfil da cliente com o cartão
 *    completo → "Prêmio usado" → "Sim, usou" → o cartão começa de novo.
 *
 *  Os cabeçalhos ("Configurações", "Clientes") e o topo do perfil são
 *  desenhados aqui. Seletor que deixar de existir avisa no console
 *  (PLAYBOOK_IA.md, seção 4). */

const SERVICES = [
  { id: 's1', title: 'Volume Brasileiro' },
  { id: 's2', title: 'Clássico Fio a Fio' },
  { id: 's3', title: 'Manutenção' },
  { id: 's4', title: 'Lash Lifting' },
];
const START: LoyaltyFormState = { enabled: false, goal: 8, reward: '', serviceIds: [] };
const FINAL: LoyaltyFormState = { enabled: true, goal: 10, reward: 'uma manutenção grátis', serviceIds: ['s1', 's3'] };
const CLIENT = 'Ana Souza';

const SEL = {
  header: '[data-tour="fidelidade-header"]',
  toggle: '[data-action="loyalty-switch"]',
  plus: '[data-action="goal-plus"]',
  reward: '[data-field="reward"]',
  s1: '[data-service="s1"]',
  s3: '[data-service="s3"]',
  save: '[data-action="save-loyalty"]',
  stampCard: '[data-tut="stamp-card"]',
  redeemAsk: '[data-action="redeem-ask"]',
  redeemConfirm: '[data-action="redeem-confirm"]',
};

const noop = () => {};

export function LoyaltyScene({ runId, root, tap, caption, onEnd }: SceneProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [screen, setScreen] = useState<'config' | 'profile'>('config');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<LoyaltyFormState>(START);
  const [save, setSave] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [stamps, setStamps] = useState(10);
  const [confirming, setConfirming] = useState(false);
  const [redeeming, setRedeeming] = useState(false);
  const [redeemed, setRedeemed] = useState(false);

  useEffect(() => {
    setScreen('config');
    setOpen(false);
    setForm(START);
    setSave('idle');
    setStamps(10);
    setConfirming(false);
    setRedeeming(false);
    setRedeemed(false);
    if (scrollRef.current) scrollRef.current.scrollTop = 0;

    const timers: ReturnType<typeof setTimeout>[] = [];
    // Mesmo ritmo aprovado nos outros tutoriais (PACE 1,4).
    const PACE = 1.4;
    const at = (ms: number, run: () => void) => timers.push(setTimeout(run, ms * PACE));
    const scene = () => scrollRef.current;
    const set = (patch: Partial<LoyaltyFormState>) => setForm((f) => ({ ...f, ...patch }));

    at(0, () => caption('Com o Pro, a cliente junta selos a cada atendimento e ganha um prêmio. O app conta sozinho.'));

    // 1. Abrir e ligar.
    at(1400, () => caption('Na Config, abra “Cartão fidelidade” e ligue o cartão.', 1));
    at(2000, () => scrollToChild(scene(), SEL.header, 140));
    at(3200, () => tap(SEL.header));
    at(3500, () => setOpen(true));
    at(4500, () => tap(SEL.toggle));
    at(4800, () => set({ enabled: true }));

    // 2. Meta.
    at(5800, () => caption('Escolha a cada quantos atendimentos ela ganha o prêmio.', 2));
    at(6400, () => scrollToChild(scene(), SEL.plus, 300));
    at(7600, () => tap(SEL.plus));
    at(7900, () => set({ goal: 9 }));
    at(8500, () => tap(SEL.plus));
    at(8800, () => set({ goal: 10 }));

    // 3. Prêmio.
    at(9800, () => caption('Escreva o prêmio que ela ganha.', 3));
    at(10500, () => tap(SEL.reward));
    const words = FINAL.reward.split(' ');
    words.forEach((_, i) => at(10800 + i * 220, () => set({ reward: words.slice(0, i + 1).join(' ') })));

    // 4. Serviços que contam selo.
    at(12400, () => caption('Marque os serviços que contam selo.', 4));
    at(13000, () => scrollToChild(scene(), SEL.s1, 240));
    at(14200, () => tap(SEL.s1));
    at(14500, () => set({ serviceIds: ['s1'] }));
    at(15200, () => tap(SEL.s3));
    at(15500, () => set({ serviceIds: ['s1', 's3'] }));

    // 5. Salvar.
    at(16500, () => caption('Toque em “Salvar cartão fidelidade”.', 5));
    at(17100, () => scrollToChild(scene(), SEL.save, 520));
    at(18300, () => tap(SEL.save));
    at(18600, () => setSave('saving'));
    at(19600, () => setSave('saved'));

    // 6. Cartão completo no perfil da cliente.
    at(20800, () => caption('Quando a cliente completa o cartão, aparece “🎁 Ganhou o prêmio!” no perfil dela e na Agenda.', 6));
    at(21400, () => {
      setScreen('profile');
      if (scene()) scene()!.scrollTop = 0;
    });
    at(21800, () => {
      const card = root()?.querySelector(SEL.stampCard);
      if (card) card.classList.add('tut-glow');
      else console.warn('[tutorial] não achei o cartão de selos — o roteiro precisa de ajuste.');
    });

    // 7. Prêmio usado.
    at(24200, () => caption('Deu o prêmio? Toque em “Prêmio usado” e confirme. O cartão começa de novo.', 7));
    at(24400, () => root()?.querySelector(SEL.stampCard)?.classList.remove('tut-glow'));
    at(25200, () => tap(SEL.redeemAsk));
    at(25500, () => setConfirming(true));
    at(26700, () => tap(SEL.redeemConfirm));
    at(27000, () => setRedeeming(true));
    at(27800, () => {
      setRedeeming(false);
      setConfirming(false);
      setRedeemed(true);
      setStamps(0);
    });
    at(28300, () => caption('Prontinho! O app conta sozinho cada atendimento concluído.', 'fim'));
    at(33000, onEnd);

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
            <SectionCard icon={Wallet} title="Sinal contra falta" isOpen={false} onToggle={noop}>
              {null}
            </SectionCard>
            <SectionCard icon={Gift} title="Cartão fidelidade" isOpen={open} onToggle={noop} dataTour="fidelidade-header">
              <LoyaltyForm
                form={form}
                startedAt={null}
                services={SERVICES}
                saving={save === 'saving'}
                done={save === 'saved'}
                dirty={dirty}
                error={null}
                onChange={noop}
                onToggleService={noop}
                onSave={noop}
              />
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
            <h1 className="font-serif-pro font-semibold text-2xl text-ink leading-tight">Clientes</h1>
            <Users className="absolute right-4 w-5 h-5 text-ink-soft" />
          </header>
          <ExampleClientProfile name={CLIENT}>
            <div data-tut="stamp-card" className="rounded-2xl">
              <LoyaltyStampCardView
                card={loyaltyCard(stamps, 0, FINAL.goal)}
                reward={FINAL.reward}
                confirming={confirming}
                saving={redeeming}
                error={null}
                redeemed={redeemed}
                onAskRedeem={noop}
                onCancelRedeem={noop}
                onRedeem={noop}
              />
            </div>
          </ExampleClientProfile>
        </div>
      )}
    </div>
  );
}
