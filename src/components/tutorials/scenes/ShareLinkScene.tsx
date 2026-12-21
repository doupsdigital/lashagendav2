'use client';

import React, { useEffect, useRef, useState } from 'react';
import { CalendarX, Clock, Home, Link2, PauseCircle, Settings, SlidersHorizontal, Store } from 'lucide-react';
import { SectionCard } from '@/components/app-shell/SectionCard';
import { ShareLinkButtonView } from '@/components/app-shell/ShareLinkButton';
import { LinkShareView } from '@/components/config/LinkSection';
import { PRODUCTION_DOMAIN } from '@/lib/public-url';
import type { SceneProps } from '../TutorialPlayer';
import { scrollToChild } from './scroll';
import { TutorialHome } from './TutorialHome';

/** Tutorial "Divulgar o seu link" (2026-12-21) — os dois lugares do link, com
 *  os componentes REAIS: no Início, o cartão "Compartilhe seu Catálogo"
 *  (`ShareCatalogCard` + `ShareLinkButtonView`); na Config, "Meu link"
 *  (`SectionCard` + `LinkShareView`, a mesma tela do `LinkSection`):
 *
 *    Início → "Copiar Link Público" (Link copiado!) → Config → "Meu link" →
 *    bio do Instagram / "Compartilhar" → QR code ("Baixar" / "Imprimir"),
 *    em destaque.
 *
 *  O QR é gerado aqui mesmo, no navegador (mesmas cores do QR de verdade,
 *  `lib/studio/link-qr.ts`), para o link de exemplo. Nada é copiado de
 *  verdade: os botões só mudam na tela. Os cabeçalhos "Início" e
 *  "Configurações" são desenhados aqui. Seletor que deixar de existir avisa
 *  no console (PLAYBOOK_IA.md, seção 4). */

const EXAMPLE_SLUG = 'studiobella';
const DISPLAY = `${EXAMPLE_SLUG}.${PRODUCTION_DOMAIN}`;

const SEL = {
  homeCopy: '[data-action="copy-public-link"]',
  homeCard: '[data-share-card]',
  header: '[data-tour="link-header"]',
  share: '[data-action="share-link"]',
  download: '[data-action="qr-download"]',
};

const noop = () => {};

function TitleBar({ title, icon }: { title: string; icon: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-20 h-[60px] bg-surface border-b border-linen flex items-center justify-center relative px-4">
      <h1 className="font-serif-pro font-semibold text-2xl text-ink leading-tight">{title}</h1>
      <span className="absolute right-4">{icon}</span>
    </header>
  );
}

export function ShareLinkScene({ runId, slug, root, tap, caption, onEnd }: SceneProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [screen, setScreen] = useState<'inicio' | 'config'>('inicio');
  const [homeCopied, setHomeCopied] = useState(false);
  const [open, setOpen] = useState(false);
  const [qr, setQr] = useState('');

  // QR de exemplo, gerado uma vez (biblioteca carregada só aqui).
  useEffect(() => {
    let alive = true;
    import('qrcode')
      .then((QRCode) =>
        QRCode.toDataURL(`https://${DISPLAY}`, {
          errorCorrectionLevel: 'M',
          margin: 2,
          width: 352,
          color: { dark: '#2C1810', light: '#FFFFFF' },
        })
      )
      .then((url) => alive && setQr(url))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    setScreen('inicio');
    setHomeCopied(false);
    setOpen(false);
    if (scrollRef.current) scrollRef.current.scrollTop = 0;

    const timers: ReturnType<typeof setTimeout>[] = [];
    // Mesmo ritmo aprovado nos outros tutoriais (PACE 1,4).
    const PACE = 1.4;
    const at = (ms: number, run: () => void) => timers.push(setTimeout(run, ms * PACE));
    const scene = () => scrollRef.current;

    at(0, () => caption('Seu catálogo tem um link só seu. Ele fica em dois lugares.'));

    // 1. Início: o jeito mais rápido.
    at(1300, () => caption('O jeito mais rápido: no Início, toque em “Copiar Link Público”.', 1));
    at(2000, () => scrollToChild(scene(), SEL.homeCard, 220));
    at(3200, () => tap(SEL.homeCopy));
    at(3500, () => {
      setHomeCopied(true);
      root()?.querySelector(SEL.homeCard)?.classList.add('tut-glow');
    });

    // 2. Config → "Meu link" (mais opções).
    at(5600, () => caption('Para mais opções, vá em Config e toque em “Meu link”.', 2));
    at(6600, () => {
      if (scene()) scene()!.scrollTop = 0;
      setScreen('config');
    });
    at(7800, () => tap(SEL.header));
    at(8200, () => setOpen(true));
    at(8700, () => scrollToChild(scene(), SEL.header, 72));

    // 3. Bio do Instagram / WhatsApp.
    at(9800, () => caption('Cole na bio do Instagram. Ou toque em “Compartilhar” para mandar no WhatsApp.', 3));
    at(11100, () => tap(SEL.share));

    // 4. QR code para o estúdio.
    at(12300, () => caption('No estúdio, use o QR code: toque em “Baixar” ou “Imprimir”.', 4));
    at(13000, () => scrollToChild(scene(), SEL.download, 560));
    at(14500, () => tap(SEL.download));
    at(15200, () => {
      const box = root()?.querySelector(SEL.download)?.closest('.rounded-xl.border');
      if (box) box.classList.add('tut-glow');
      else console.warn('[tutorial] não achei o quadro do QR code — o roteiro precisa de ajuste.');
      caption('Prontinho! A cliente aponta a câmera para o QR e abre seu catálogo.', 'fim');
    });
    at(19700, onEnd);

    return () => timers.forEach(clearTimeout);
    // `tap`, `root`, `caption` e `onEnd` são estáveis (useCallback no player).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runId]);

  if (screen === 'inicio') {
    return (
      <div ref={scrollRef} className="tut-scroll bg-cream text-ink font-body-pro">
        <TitleBar title="Início" icon={<Home className="w-5 h-5 text-ink-soft" />} />
        <TutorialHome slug={slug} shareButton={<ShareLinkButtonView copied={homeCopied} onCopy={noop} />} />
      </div>
    );
  }

  return (
    <div ref={scrollRef} className="tut-scroll tut-fade-in bg-cream text-ink font-body-pro">
      <TitleBar title="Configurações" icon={<Settings className="w-5 h-5 text-ink-soft" />} />
      <main className="px-5 pt-6 pb-6 flex flex-col gap-5">
        <SectionCard icon={Store} title="Meu negócio" isOpen={false} onToggle={noop}>
          {null}
        </SectionCard>
        <SectionCard icon={Link2} title="Meu link" isOpen={open} onToggle={noop} dataTour="link-header">
          <div className="flex flex-col gap-4">
            <LinkShareView
              display={DISPLAY}
              qrDataUrl={qr}
              downloadName="qr-exemplo.png"
              printHref="#"
              copied={false}
              canShare
              onCopy={noop}
              onShare={noop}
            />
            <button type="button" className="self-start text-[15px] font-bold text-rose-600">
              Trocar o endereço do link
            </button>
          </div>
        </SectionCard>
        <SectionCard icon={SlidersHorizontal} title="Regras de agendamento" isOpen={false} onToggle={noop}>
          {null}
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
