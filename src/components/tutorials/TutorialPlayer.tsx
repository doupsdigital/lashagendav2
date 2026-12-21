'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { RotateCcw, X, ArrowRight, Check } from 'lucide-react';
import type { Tutorial, TutorialKey } from '@/lib/tutorials';
import { capture } from '@/lib/analytics';
import { EditServiceScene } from './scenes/EditServiceScene';
import { AddServiceScene } from './scenes/AddServiceScene';
import { BusinessHoursScene } from './scenes/BusinessHoursScene';
import { ScheduleBlocksScene } from './scenes/ScheduleBlocksScene';
import { ApproveBookingScene } from './scenes/ApproveBookingScene';
import { ShareLinkScene } from './scenes/ShareLinkScene';
import { InstallNotificationsScene } from './scenes/InstallNotificationsScene';
import { ManualBookingScene } from './scenes/ManualBookingScene';
import { CompleteNoShowScene } from './scenes/CompleteNoShowScene';
import { RescheduleCancelScene } from './scenes/RescheduleCancelScene';
import { BookingRulesScene } from './scenes/BookingRulesScene';
import { ClientSheetScene } from './scenes/ClientSheetScene';
import { LoyaltyScene } from './scenes/LoyaltyScene';
import { DepositScene } from './scenes/DepositScene';
import '@/styles/tutorials.css';

/** O que cada cena recebe do player. */
export interface SceneProps {
  /** Muda a cada "Ver de novo": a cena volta ao começo. */
  runId: number;
  /** Estúdio de quem assiste (links dos cartões reais apontam para ele). */
  slug: string;
  /** A área do app dentro do celular (onde a cena procura os botões). */
  root: () => HTMLElement | null;
  /** Mostra o "dedo" no centro do elemento do seletor. */
  tap: (selector: string) => void;
  /** Legenda embaixo do celular. `step`: número da etapa (bolinha rosa e
   *  pontinhos de progresso), 'fim' para a legenda final (✓ verde), ou nada
   *  para legendas sem etapa (a abertura). */
  caption: (text: string, step?: number | 'fim') => void;
  /** A cena terminou. */
  onEnd: () => void;
}

const SCENES: Record<TutorialKey, React.ComponentType<SceneProps>> = {
  'editar-servico': EditServiceScene,
  'adicionar-servico': AddServiceScene,
  horarios: BusinessHoursScene,
  bloqueios: ScheduleBlocksScene,
  aprovar: ApproveBookingScene,
  'divulgar-link': ShareLinkScene,
  'instalar-avisos': InstallNotificationsScene,
  'agendar-cliente': ManualBookingScene,
  'concluir-falta': CompleteNoShowScene,
  'remarcar-cancelar': RescheduleCancelScene,
  regras: BookingRulesScene,
  ficha: ClientSheetScene,
  fidelidade: LoyaltyScene,
  sinal: DepositScene,
};

const DESIGN_W = 390;
const DESIGN_H = 844;
const BEZEL = 6;

/** Player em tela cheia (2026-12-21): o celular com a cena, "Ver de novo" e
 *  "Fazer agora". A cena é interface real do app, mas só de exemplo: nada
 *  nela responde a toque (`inert`) nem grava dado. */
export function TutorialPlayer({ tutorial, slug, onClose }: { tutorial: Tutorial; slug: string; onClose: () => void }) {
  const Scene = SCENES[tutorial.key];
  const appRef = useRef<HTMLDivElement>(null);
  const [runId, setRunId] = useState(0);
  const [done, setDone] = useState(false);
  const [frame, setFrame] = useState({ w: 300, h: 640 });
  const [tapAt, setTapAt] = useState<{ x: number; y: number; n: number } | null>(null);
  const [cap, setCap] = useState<{ text: string; step?: number | 'fim'; n: number }>({ text: '', n: 0 });
  const caption = useCallback((text: string, step?: number | 'fim') => {
    setCap((prev) => ({ text, step, n: prev.n + 1 }));
  }, []);

  // Tamanho do celular: o maior que cabe na tela, com o título e os botões.
  useEffect(() => {
    const measure = () => {
      // Sobra espaço para o título, a legenda e os botões.
      let h = Math.min(window.innerHeight - 290, 760);
      let w = (h * (DESIGN_W + BEZEL * 2)) / (DESIGN_H + BEZEL * 2);
      const maxW = window.innerWidth - 40;
      if (w > maxW) {
        w = maxW;
        h = (w * (DESIGN_H + BEZEL * 2)) / (DESIGN_W + BEZEL * 2);
      }
      setFrame({ w, h });
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  // Trava a rolagem da página e fecha no Esc.
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    capture('tutorial_open', { tutorial: tutorial.key });
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose, tutorial.key]);

  const scale = (frame.w - BEZEL * 2) / DESIGN_W;
  const root = useCallback(() => appRef.current, []);

  const tap = useCallback((selector: string) => {
    const app = appRef.current;
    const el = app?.querySelector<HTMLElement>(selector);
    if (!app || !el) {
      console.warn(`[tutorial] botão não encontrado: ${selector} — o roteiro precisa de ajuste.`);
      return;
    }
    const a = app.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const s = a.width / DESIGN_W || 1;
    setTapAt((prev) => ({
      x: (r.left + r.width / 2 - a.left) / s,
      y: (r.top + r.height / 2 - a.top) / s,
      n: (prev?.n ?? 0) + 1,
    }));
  }, []);

  const onEnd = useCallback(() => {
    setDone(true);
    capture('tutorial_done', { tutorial: tutorial.key });
  }, [tutorial.key]);

  const replay = () => {
    setDone(false);
    setTapAt(null);
    setCap((prev) => ({ text: '', n: prev.n + 1 }));
    setRunId((n) => n + 1);
  };

  return (
    <div className="fixed inset-0 z-[80] flex flex-col items-center bg-rose-950/80 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={`Tutorial: ${tutorial.title}`}>
      <div className="w-full max-w-md flex items-center gap-3 px-5 pt-4 pb-3 text-white">
        <div className="flex-1 min-w-0">
          <p className="text-[12px] font-bold uppercase tracking-wider text-rose-200">Tutorial</p>
          <h2 className="text-[18px] font-bold leading-tight truncate">{tutorial.title}</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar tutorial"
          className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center active:scale-95 transition"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 min-h-0 flex items-center justify-center">
        <div className="tut-frame" style={{ width: frame.w, height: frame.h, padding: BEZEL }}>
          <div className="tut-screen" aria-hidden="true">
            <div className="tut-design" style={{ transform: `scale(${scale})` }}>
              <div className="tut-statusbar">
                <span>9:41</span>
                <span className="tut-island" />
                <span>●●●</span>
              </div>
              <div ref={appRef} className="tut-app" inert>
                <Scene runId={runId} slug={slug} root={root} tap={tap} caption={caption} onEnd={onEnd} />
                {tapAt && <span key={tapAt.n} className="tut-tap" style={{ left: tapAt.x, top: tapAt.y }} />}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Legenda do passo (2026-12-21, pedidos da dona): quem não acompanha só
          pelo toque entende pelo texto. A cada troca a caixa pulsa (key muda),
          o número vira bolinha e os pontinhos mostram quanto falta. */}
      <div className="w-full max-w-md px-5 pt-3">
        <div className="tut-steps" aria-hidden="true">
          {Array.from({ length: tutorial.steps }, (_, i) => {
            const current = typeof cap.step === 'number' ? cap.step : cap.step === 'fim' ? tutorial.steps + 1 : 0;
            const state = i + 1 < current ? 'is-done' : i + 1 === current ? 'is-current' : '';
            return <span key={i} className={`tut-step-dot ${state}`} />;
          })}
        </div>
        <p key={cap.n} aria-live="polite" className={`tut-caption${cap.text ? ' is-new' : ''}`}>
          {typeof cap.step === 'number' && <span className="tut-caption-num">{cap.step}</span>}
          {cap.step === 'fim' && (
            <span className="tut-caption-num is-fim">
              <Check className="w-4 h-4" strokeWidth={3} />
            </span>
          )}
          <span className="tut-caption-text">{cap.text}</span>
        </p>
      </div>

      <div className="w-full max-w-md flex gap-3 px-5 pt-3 pb-6">
        <button
          type="button"
          onClick={replay}
          className={`h-12 flex-1 rounded-full text-[15px] font-bold inline-flex items-center justify-center gap-2 active:scale-95 transition ${
            done ? 'bg-white text-rose-700' : 'bg-white/15 text-white'
          }`}
        >
          <RotateCcw className="w-4 h-4" /> Ver de novo
        </button>
        <Link
          href={tutorial.doHref(slug)}
          className="h-12 flex-[1.4] rounded-full bg-rose-600 text-white text-[15px] font-bold inline-flex items-center justify-center gap-2 active:scale-95 transition"
        >
          {tutorial.doLabel} <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
