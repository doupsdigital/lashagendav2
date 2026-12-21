'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Bell, CalendarX, Clock, Home, Settings, UserCircle } from 'lucide-react';
import { SectionCard } from '@/components/app-shell/SectionCard';
import { InstallButton } from '@/components/app-shell/PageTitleBar';
import { InstallHelpSheet, type InstallHelpPlatform } from '@/components/app-shell/InstallHelpSheet';
import { NotificationsPanel, PUSH_PRIMARY, PUSH_SECONDARY } from '@/components/config/NotificationsSection';
import { PushActivationView, type Phase } from '@/components/push/PushActivationFlow';
import type { SceneProps } from '../TutorialPlayer';
import { scrollToChild } from './scroll';
import { TutorialHome } from './TutorialHome';

/** Tutorial "Instalar o app e ligar os avisos" (2026-12-21) — com os
 *  componentes REAIS: a pílula "Instalar" do cabeçalho (`InstallButton`), o
 *  passo a passo de instalação (`InstallHelpSheet`, no aparelho de quem
 *  assiste: iPhone ou Android) e, na Config, o cartão "Notificações"
 *  (`NotificationsPanel` + `PushActivationView`, a mesma tela do
 *  `PushActivationFlow`):
 *
 *    "Instalar" → os 3 passos (um por vez, em destaque) → "Entendi" →
 *    Config → "Notificações" → "Ativar notificações" → "Permitir" (o celular
 *    pergunta) → chega o aviso de teste → "Sim, recebi" → "Notificações
 *    ativas!".
 *
 *  O pedido de permissão do celular e o aviso que chega são do sistema, não
 *  do app: o aviso é desenhado aqui (genérico), e o pedido fica só na
 *  legenda. Seletor que deixar de existir avisa no console (PLAYBOOK_IA.md,
 *  seção 4). */

const SEL = {
  install: '[data-install-button]',
  steps: '[data-install-help] .rounded-xl.bg-cream',
  understood: '[data-install-help] .relative > button:last-of-type',
  header: '[data-tour="notificacoes-header"]',
  activate: '[data-action="push-activate"]',
  yes: '[data-action="push-yes"]',
  panel: '[data-notifications-panel]',
};

const noop = () => {};

function TitleBar({ title, icon, right }: { title: string; icon: React.ReactNode; right?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-20 h-[60px] bg-surface border-b border-linen flex items-center justify-center relative px-4">
      <h1 className="font-serif-pro font-semibold text-2xl text-ink leading-tight">{title}</h1>
      <div className="absolute right-4 flex items-center gap-3">
        {right}
        {icon}
      </div>
    </header>
  );
}

export function InstallNotificationsScene({ runId, slug, root, tap, caption, onEnd }: SceneProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [platform, setPlatform] = useState<Exclude<InstallHelpPlatform, 'in-app'>>('android');
  const [screen, setScreen] = useState<'inicio' | 'config'>('inicio');
  const [sheet, setSheet] = useState(false);
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState<Phase>('idle');
  const [sendingTest, setSendingTest] = useState(false);
  const [notif, setNotif] = useState(false);

  // Passo a passo do aparelho de quem assiste.
  useEffect(() => {
    if (/iPhone|iPad|iPod/i.test(navigator.userAgent)) setPlatform('ios');
  }, []);

  useEffect(() => {
    setScreen('inicio');
    setSheet(false);
    setOpen(false);
    setPhase('idle');
    setSendingTest(false);
    setNotif(false);
    if (scrollRef.current) scrollRef.current.scrollTop = 0;

    const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent);
    const timers: ReturnType<typeof setTimeout>[] = [];
    // Mesmo ritmo aprovado nos outros tutoriais (PACE 1,4).
    const PACE = 1.4;
    const at = (ms: number, run: () => void) => timers.push(setTimeout(run, ms * PACE));
    const scene = () => scrollRef.current;
    const glowStep = (i: number) => {
      const rows = root()?.querySelectorAll(SEL.steps);
      if (!rows || !rows[i]) {
        console.warn('[tutorial] não achei o passo da instalação — o roteiro precisa de ajuste.');
        return;
      }
      rows.forEach((r) => r.classList.remove('tut-glow'));
      rows[i].classList.add('tut-glow');
    };

    at(0, () => caption('Instale o LashAgenda no celular e receba um aviso a cada agendamento.'));

    // 1. "Instalar".
    at(1300, () => caption('Toque em “Instalar”, no alto da tela.', 1));
    at(2200, () => tap(SEL.install));
    at(2600, () => setSheet(true));

    // 2. Os 3 passos (do navegador), um por vez.
    at(3600, () =>
      caption(
        ios
          ? 'Siga os 3 passos no Safari: Compartilhar → “Adicionar à Tela de Início” → “Adicionar”.'
          : 'Siga os 3 passos no navegador: menu ⋮ → “Instalar app” → “Instalar”.',
        2
      )
    );
    at(4300, () => glowStep(0));
    at(5600, () => glowStep(1));
    at(6900, () => glowStep(2));

    // 3. Pronto: abrir pelo ícone.
    at(8200, () => caption('O ícone do LashAgenda aparece junto dos seus apps. Abra sempre por ele.', 3));
    at(9200, () => tap(SEL.understood));
    at(9500, () => setSheet(false));

    // 4. Config → Notificações → "Ativar notificações".
    at(10500, () => caption('Agora os avisos: na Config, abra “Notificações” e toque em “Ativar notificações”.', 4));
    at(11300, () => {
      if (scene()) scene()!.scrollTop = 0;
      setScreen('config');
    });
    at(12500, () => tap(SEL.header));
    at(12900, () => setOpen(true));
    at(13400, () => scrollToChild(scene(), SEL.header, 72));
    at(14600, () => tap(SEL.activate));
    at(14900, () => setPhase('activating'));

    // 5. O celular pergunta: "Permitir".
    at(15400, () => caption('O celular pergunta se o LashAgenda pode mandar avisos: toque em “Permitir”.', 5));
    at(17000, () => {
      setPhase('confirming');
      setSendingTest(true);
    });
    at(18200, () => {
      setSendingTest(false);
      setNotif(true);
    });

    // 6. Chegou o aviso de teste: "Sim, recebi".
    at(18700, () => caption('Chegou um aviso de teste no alto da tela? Toque em “Sim, recebi”.', 6));
    at(21000, () => setNotif(false));
    at(21300, () => tap(SEL.yes));
    at(21600, () => setPhase('confirmed'));
    at(22000, () => {
      root()?.querySelector(SEL.panel)?.classList.add('tut-glow');
      caption('Prontinho! Cada agendamento novo chega como aviso no seu celular.', 'fim');
    });
    at(26500, onEnd);

    return () => timers.forEach(clearTimeout);
    // `tap`, `root`, `caption` e `onEnd` são estáveis (useCallback no player).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runId]);

  return (
    <>
      {screen === 'inicio' ? (
        <div ref={scrollRef} className="tut-scroll bg-cream text-ink font-body-pro">
          <TitleBar title="Início" icon={<Home className="w-5 h-5 text-ink-soft" />} right={<InstallButton onClick={noop} />} />
          <TutorialHome slug={slug} />
          {sheet && <InstallHelpSheet platform={platform} onClose={noop} />}
        </div>
      ) : (
        <div ref={scrollRef} className="tut-scroll tut-fade-in bg-cream text-ink font-body-pro">
          <TitleBar title="Configurações" icon={<Settings className="w-5 h-5 text-ink-soft" />} />
          <main className="px-5 pt-6 pb-6 flex flex-col gap-5">
            <SectionCard icon={Clock} title="Horários de atendimento" isOpen={false} onToggle={noop}>
              {null}
            </SectionCard>
            <SectionCard icon={CalendarX} title="Bloqueios e folgas" isOpen={false} onToggle={noop}>
              {null}
            </SectionCard>
            <SectionCard icon={Bell} title="Notificações" isOpen={open} onToggle={noop} dataTour="notificacoes-header">
              <NotificationsPanel>
                <PushActivationView
                  phase={phase}
                  sendingTest={sendingTest}
                  testProblem=""
                  activateError=""
                  lastError={null}
                  subscribing={false}
                  isIOS={platform === 'ios'}
                  textClassName="text-ink-soft"
                  primaryButtonClassName={PUSH_PRIMARY}
                  secondaryButtonClassName={PUSH_SECONDARY}
                  onActivate={noop}
                  onConfirm={noop}
                  onNotReceived={noop}
                  onRetest={noop}
                />
              </NotificationsPanel>
            </SectionCard>
            <SectionCard icon={UserCircle} title="Minha conta" isOpen={false} onToggle={noop}>
              {null}
            </SectionCard>
          </main>
        </div>
      )}

      {/* O aviso do celular (desenhado aqui, genérico). */}
      {notif && (
        <div className="tut-notif" aria-hidden="true">
          <span className="tut-notif-icon">
            <Bell className="w-4 h-4" />
          </span>
          <span className="min-w-0">
            <b>Notificação de teste</b>
            <span>Se você recebeu isso, as notificações do LashAgenda estão funcionando neste aparelho.</span>
          </span>
        </div>
      )}
    </>
  );
}
