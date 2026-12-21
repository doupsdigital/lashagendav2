'use client';

import React, { useEffect, useRef, useState } from 'react';
import { CalendarPlus, ChevronLeft, ChevronRight, ClipboardList, MessageCircle, Users } from 'lucide-react';
import {
  ClientSheetLayout,
  ConsentBlockView,
  HEALTH_ICONS,
  SheetTabView,
  TECH_ICONS,
  type FormState,
  type FormValue,
  type SheetTabKey,
} from '@/components/clients/ClientSheetForm';
import { TECH_SECTIONS } from '@/lib/clients/client-technical';
import { HEALTH_SECTIONS } from '@/lib/clients/client-health';
import type { SceneProps } from '../TutorialPlayer';
import { scrollToChild } from './scroll';

/** Tutorial Pro "Ficha da cliente" (2026-12-21) — com as telas REAIS da ficha
 *  (`ClientSheetLayout`, `SheetTabView` e `ConsentBlockView`, as mesmas do
 *  `ClientSheetForm`), na ordem do app:
 *
 *    perfil da cliente → "Ficha da cliente" → ficha técnica (olho, técnica,
 *    curvatura) → "Salvar ficha técnica" → aba "Saúde e cuidados" → "Ela
 *    autorizou — registrar" → respostas → "Salvar saúde e cuidados".
 *
 *  O perfil da cliente (só o topo e o atalho da ficha) e a barra "Clientes"
 *  são desenhados aqui: a tela de verdade busca histórico, fidelidade e
 *  resumo no servidor. Seletor que deixar de existir avisa no console
 *  (PLAYBOOK_IA.md, seção 4). */

const CLIENT = 'Ana Souza';

const field = (key: string, value: string) => `[data-field="${key}"] [data-value="${value}"]`;
const SEL = {
  sheetCard: '[data-tut="sheet-card"]',
  eye: field('formato_olho', 'amendoado'),
  density: field('densidade_cilios_naturais', 'medios'),
  techniqueField: '[data-field="tecnica_preferida"]',
  technique: field('tecnica_preferida', 'volume_brasileiro'),
  curl: field('curvatura_preferida', 'C'),
  save: '[data-action="save-sheet"]',
  // As duas abas ficam montadas (uma escondida): o botão que conta é o da aba visível.
  saveVisible: '[data-action="save-sheet"]:not(.hidden *)',
  healthTab: '[data-tab="health"]',
  consent: '[data-action="consent-give"]',
  before: field('fez_extensao_antes', 'true'),
  lenses: field('usa_lentes_contato', 'true'),
  sensitive: field('olhos_sensiveis', 'false'),
};

const noop = () => {};

export function ClientSheetScene({ runId, slug, tap, caption, onEnd }: SceneProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [screen, setScreen] = useState<'profile' | 'sheet'>('profile');
  const [tab, setTab] = useState<SheetTabKey>('technical');
  const [tech, setTech] = useState<FormState>({});
  const [health, setHealth] = useState<FormState>({});
  const [techSave, setTechSave] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [healthSave, setHealthSave] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [consentAt, setConsentAt] = useState<string | null>(null);
  const [consentBusy, setConsentBusy] = useState(false);

  useEffect(() => {
    setScreen('profile');
    setTab('technical');
    setTech({});
    setHealth({});
    setTechSave('idle');
    setHealthSave('idle');
    setConsentAt(null);
    setConsentBusy(false);
    if (scrollRef.current) scrollRef.current.scrollTop = 0;

    const timers: ReturnType<typeof setTimeout>[] = [];
    // Mesmo ritmo aprovado nos outros tutoriais (PACE 1,4).
    const PACE = 1.4;
    const at = (ms: number, run: () => void) => timers.push(setTimeout(run, ms * PACE));
    const scene = () => scrollRef.current;
    const setT = (key: string, value: FormValue) => {
      setTechSave('idle');
      setTech((f) => ({ ...f, [key]: value }));
    };
    const setH = (key: string, value: FormValue) => {
      setHealthSave('idle');
      setHealth((f) => ({ ...f, [key]: value }));
    };

    at(0, () => caption('Com o Pro, cada cliente tem uma ficha: a técnica que você usa nela e os cuidados de saúde.'));

    // 1. Abrir a ficha pelo perfil da cliente.
    at(1400, () => caption('Em Clientes, abra a cliente e toque em “Ficha da cliente”.', 1));
    at(2400, () => tap(SEL.sheetCard));
    at(2800, () => {
      setScreen('sheet');
      if (scene()) scene()!.scrollTop = 0;
    });

    // 2. Perfil do olho.
    at(3800, () => caption('Na “Ficha técnica”, é só tocar nas opções. Primeiro, como é o olho dela.', 2));
    at(4600, () => scrollToChild(scene(), SEL.eye, 260));
    at(5800, () => tap(SEL.eye));
    at(6100, () => setT('formato_olho', 'amendoado'));
    at(6900, () => tap(SEL.density));
    at(7200, () => setT('densidade_cilios_naturais', 'medios'));

    // 3. Técnica preferida.
    at(8200, () => caption('Depois, a técnica e a curvatura que ficam melhor nela.', 3));
    at(8800, () => scrollToChild(scene(), SEL.techniqueField, 150));
    at(10200, () => tap(SEL.technique));
    at(10500, () => setT('tecnica_preferida', 'volume_brasileiro'));
    at(11300, () => tap(SEL.curl));
    at(11600, () => setT('curvatura_preferida', 'C'));

    // 4. Salvar a técnica.
    at(12600, () => caption('Toque em “Salvar ficha técnica”.', 4));
    at(13400, () => tap(SEL.saveVisible));
    at(13700, () => setTechSave('saving'));
    at(14700, () => setTechSave('saved'));

    // 5. Saúde: autorização primeiro.
    at(15700, () => caption('Na aba “Saúde e cuidados”, pergunte se ela autoriza guardar. Depois, registre.', 5));
    at(16300, () => {
      if (scene()) scene()!.scrollTo({ top: 0, behavior: 'smooth' });
    });
    at(17300, () => tap(SEL.healthTab));
    at(17600, () => setTab('health'));
    at(18900, () => scrollToChild(scene(), SEL.consent, 420));
    at(20100, () => tap(SEL.consent));
    at(20400, () => setConsentBusy(true));
    at(21200, () => {
      setConsentBusy(false);
      setConsentAt(new Date().toISOString());
    });

    // 6. Responder com ela e salvar.
    at(22200, () => caption('Responda junto com ela e toque em “Salvar saúde e cuidados”.', 6));
    at(22800, () => scrollToChild(scene(), SEL.before, 200));
    at(24000, () => tap(SEL.before));
    at(24300, () => setH('fez_extensao_antes', true));
    at(25000, () => scrollToChild(scene(), SEL.lenses, 200));
    at(26000, () => tap(SEL.lenses));
    at(26300, () => setH('usa_lentes_contato', true));
    at(27000, () => tap(SEL.sensitive));
    at(27300, () => setH('olhos_sensiveis', false));
    at(28300, () => tap(SEL.saveVisible));
    at(28600, () => setHealthSave('saving'));
    at(29600, () => setHealthSave('saved'));
    at(30100, () =>
      caption('Prontinho! A ficha fica guardada só para você, e aparece também quando você abre o horário dela na Agenda.', 'fim')
    );
    at(35000, onEnd);

    return () => timers.forEach(clearTimeout);
    // `tap`, `caption` e `onEnd` são estáveis (useCallback no player).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runId]);

  const createdAt = new Date(Date.now() - 1000 * 60 * 60 * 24 * 40).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
  const techSaved = techSave === 'saved';
  const healthSaved = healthSave === 'saved';

  return (
    <div ref={scrollRef} className="tut-scroll bg-cream text-ink font-body-pro">
      <header className="sticky top-0 z-20 h-[60px] bg-surface border-b border-linen flex items-center justify-center relative px-4">
        <h1 className="font-serif-pro font-semibold text-2xl text-ink leading-tight">Clientes</h1>
        <Users className="absolute right-4 w-5 h-5 text-ink-soft" />
      </header>

      {screen === 'profile' ? (
        <main className="px-5 pt-6 pb-6 flex flex-col gap-4">
          <span className="self-start flex items-center gap-1 text-[15px] font-semibold text-ink-soft -ml-1">
            <ChevronLeft className="w-4 h-4" /> Clientes
          </span>
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-rose-100 text-rose-700 text-xl font-bold flex items-center justify-center shrink-0">A</div>
            <div className="min-w-0">
              <h2 className="font-serif-pro font-bold text-2xl text-ink leading-tight">{CLIENT}</h2>
              <p className="text-sm text-ink-soft">Chegou pelo catálogo em {createdAt}</p>
            </div>
          </div>
          <span className="h-12 rounded-xl bg-rose-600 text-white text-[15px] font-bold flex items-center justify-center gap-2">
            <CalendarPlus className="w-5 h-5" /> Agendar
          </span>
          <span className="h-12 rounded-xl border border-linen bg-surface text-ink text-[15px] font-bold flex items-center justify-center gap-2">
            <MessageCircle className="w-5 h-5 text-emerald-600" /> WhatsApp · (11) 99999-9999
          </span>
          <span data-tut="sheet-card" className="rounded-2xl bg-surface border border-linen px-4 py-3 flex items-center gap-3">
            <span className="w-10 h-10 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
              <ClipboardList className="w-5 h-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-bold text-ink">Ficha da cliente</span>
              <span className="block text-sm text-ink-soft truncate">Técnica: não preenchida</span>
              <span className="block text-sm text-ink-soft truncate">Saúde: falta a autorização da cliente</span>
            </span>
            <ChevronRight className="w-5 h-5 text-ink-faint shrink-0" />
          </span>
        </main>
      ) : (
        <main className="tut-fade-in px-5 pt-6 pb-6 flex flex-col gap-4">
          <ClientSheetLayout
            slug={slug}
            clientId=""
            clientName={CLIENT}
            updatedAt={techSaved || healthSaved ? new Date().toISOString() : null}
            tab={tab}
            onTabChange={noop}
            technical={
              <SheetTabView
                tab="technical"
                sections={TECH_SECTIONS}
                icons={TECH_ICONS}
                state={tech}
                saving={techSave === 'saving'}
                dirty={techSave === 'idle' && Object.keys(tech).length > 0}
                justSaved={techSaved}
                error={null}
                onChange={noop}
                onSave={noop}
              />
            }
            health={
              <>
                <ConsentBlockView
                  consentAt={consentAt}
                  busy={consentBusy}
                  confirming={false}
                  error={null}
                  onGive={noop}
                  onAskWithdraw={noop}
                  onCancelWithdraw={noop}
                  onWithdraw={noop}
                />
                {consentAt && (
                  <SheetTabView
                    tab="health"
                    sections={HEALTH_SECTIONS}
                    icons={HEALTH_ICONS}
                    state={health}
                    saving={healthSave === 'saving'}
                    dirty={healthSave === 'idle' && Object.keys(health).length > 0}
                    justSaved={healthSaved}
                    error={null}
                    onChange={noop}
                    onSave={noop}
                  />
                )}
              </>
            }
          />
        </main>
      )}
    </div>
  );
}
