'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useScrollReveal } from '@/hooks/useScrollReveal';
import { currentAdOrigin } from '@/components/tracking/ad-origin-storage';
import { CAKTO_ANUAL_PRICE, CAKTO_MENSAL_PRICE } from '@/lib/pricing';
import { SUPPORT_WHATSAPP as WHATSAPP_NUMBER } from '@/lib/support';
import type { LandingNicheContent } from './landing-content';
import '@/styles/landing-v2.css';
import '@/styles/landing-luxury.css';
import { PreviewGenerator } from './PreviewGenerator';
import { HeroFlipCard } from './HeroFlipCard';
import { ChatScene } from './ConversationScene';
import { AppTour } from './AppTour';
import { Techniques } from './Techniques';
import { GeneratorStage } from './GeneratorStage';
import { CreatingOverlay } from './CreatingOverlay';
import { PreviewRevealModal } from './PreviewRevealModal';
import { EditTour } from './EditTour';
import { SelfServeOffer } from './SelfServeOffer';
import { TrialModal } from './TrialModal';
import { TESTE_GRATIS_ATIVO } from '@/lib/teste-gratis';
import { LANDING_THEME_EVENT, LandingThemeToggle, getLandingTheme, type LandingTheme } from './LandingThemeToggle';

/** Guarda o tema (Rosé/Luxury) na prévia — a mesma rota do catálogo, que só
 *  aceita quem criou a prévia e só enquanto é prévia. */
async function savePreviewTheme(theme: LandingTheme): Promise<boolean> {
  try {
    const res = await fetch('/api/preview/style', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ theme }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
import { SelfServeFaq } from './SelfServeFaq';
import { SoloStatement } from './SoloStatement';
import {
  buildCheckoutUrl,
  clearPreview,
  setLandingVersion,
  guessSlug,
  loadPreview,
  savePreview,
  trackFunnel,
  trackPixel,
  type CaktoPlanKey,
  type FunnelPreview,
  type LandingVersion,
} from './funnel';

const AVATARS = ['/landing/avatar-lash-1.webp', '/landing/avatar-lash-2.webp', '/landing/avatar-lash-3.webp'];
/** Se o menu demorar demais pra carregar no iframe, a animação não fica
 *  presa esperando — revela mesmo assim (ele termina de carregar visível). */
const IFRAME_LOAD_TIMEOUT_MS = 7000;

interface SelfServeLandingPageProps {
  content: LandingNicheContent;
  /** `longa` (`/` e `/lash`): a história inteira. `curta` (`/lashc`, só
   *  anúncio): topo, gerador e planos. Teste A/B pelos anúncios, 2026-12-15. */
  version?: LandingVersion;
}

/** Landing nova com as animações (2026-12-15), nascida como cópia de teste
 *  (`/lash-nova`) da landing anterior, que continua guardada em
 *  `src/components/self-serve/`. A classe raiz `lpv2` é o escopo de todo CSS
 *  novo (`src/styles/landing-v2.css`). Duas versões (`version`): longa em
 *  `/` e `/lash`, curta em `/lashc`.
 *
 *  Página de vendas de autosserviço do nicho Lash (`/lash`, 2026-11-17).
 *
 *  Fluxo: ela digita só o nome → animação "Criando seu menu…" → o menu DELA
 *  em tela cheia (`PreviewRevealModal`) → "Ativar meu menu" → oferta
 *  personalizada → checkout da Cakto com `sck=<código da prévia>`. Sem
 *  WhatsApp/X1 no caminho da venda (só um link discreto de dúvidas no fim).
 *
 *  Reaproveita o visual (classes `lp-*`) e o conteúdo nichado da página `/`
 *  (`LANDING_NICHE_CONTENT.lash`), sem alterar a `/`, que continua no ar
 *  rodando a campanha atual. */
export function SelfServeLandingPage({ content, version = 'longa' }: SelfServeLandingPageProps) {
  setLandingVersion(version);
  const long = version === 'longa';
  useScrollReveal();

  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<FunnelPreview | null>(null);
  const [creating, setCreating] = useState(false);
  const [creatingUrl, setCreatingUrl] = useState('');
  const [loadedSlug, setLoadedSlug] = useState<string | null>(null);
  const [revealOpen, setRevealOpen] = useState(false);
  const [stickyVisible, setStickyVisible] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const generatorRef = useRef<HTMLElement>(null);
  const offerVisibleRef = useRef(false);
  const generatorVisibleRef = useRef(true);
  const editVisibleRef = useRef(false);

  // Prévia editável (2026-12-22): o catálogo dela, no iframe, avisa quando
  // ela abre o editor e quando salva — é o que mede se editar ajuda a vender.
  const editedRef = useRef(false);
  useEffect(() => {
    editedRef.current = Boolean(preview?.edited);
  }, [preview]);
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.data?.type !== 'PREVIEW_EDIT') return;
      if (event.data.action === 'open') trackFunnel('preview_edit_open');
      if (event.data.action === 'saved') {
        trackFunnel('preview_edit_saved');
        editedRef.current = true;
        const saved = loadPreview();
        if (saved) savePreview({ ...saved, edited: true });
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  // Prévia guardada neste aparelho (voltou à página dentro das 24h).
  useEffect(() => {
    const saved = loadPreview();
    if (saved) {
      setPreview(saved);
      setName(saved.name);
    }
  }, []);

  // Barra fixa no celular: só quando nem o gerador nem a oferta estão na tela,
  // e escondida enquanto ela assiste à animação de edição (2026-12-21, pedido
  // da dona: o botão cobria a legenda das etapas).
  useEffect(() => {
    const generator = generatorRef.current;
    const offer = document.getElementById('oferta');
    const edit = document.querySelector<HTMLElement>('.lpv2-edit');
    if (!generator || !offer) return;
    const update = () =>
      setStickyVisible(!generatorVisibleRef.current && !offerVisibleRef.current && !editVisibleRef.current);
    // A dobra da edição ocupa a tela inteira: conta como "vendo" a partir de
    // 40% dela na tela.
    const editObserver = edit
      ? new IntersectionObserver(
          ([entry]) => {
            editVisibleRef.current = entry.intersectionRatio >= 0.4;
            update();
          },
          { threshold: [0, 0.4, 0.6, 1] }
        )
      : null;
    if (edit) editObserver?.observe(edit);
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.target === generator) generatorVisibleRef.current = entry.isIntersecting;
          if (entry.target === offer) offerVisibleRef.current = entry.isIntersecting;
        }
        update();
      },
      { threshold: 0.1 }
    );
    observer.observe(generator);
    observer.observe(offer);
    return () => {
      observer.disconnect();
      editObserver?.disconnect();
    };
  }, []);

  // Rede de segurança: não prender a animação se o iframe demorar.
  useEffect(() => {
    if (!creating || !preview || loadedSlug === preview.slug) return;
    const t = window.setTimeout(() => setLoadedSlug(preview.slug), IFRAME_LOAD_TIMEOUT_MS);
    return () => window.clearTimeout(t);
  }, [creating, preview, loadedSlug]);

  // Leva ao cartão do gerador. De longe (mais de 1,5 tela), PULA direto em
  // vez de rolar: a rolagem suave atravessaria a página inteira, com todas
  // as cenas animando no caminho. Ao chegar, o cartão dá um "toque" para
  // mostrar onde ela está (2026-12-15).
  const focusGenerator = useCallback(() => {
    const section = generatorRef.current;
    if (!section) return;
    const rect = section.getBoundingClientRect();
    const far = Math.abs(rect.top + rect.height / 2 - window.innerHeight / 2) > window.innerHeight * 1.5;
    section.scrollIntoView({ behavior: far ? 'instant' : 'smooth', block: 'center' });
    if (far) {
      const card = section.querySelector<HTMLElement>('.lp-ss-gen-card');
      card?.removeAttribute('data-flash');
      void card?.offsetWidth;
      card?.setAttribute('data-flash', '');
    }
    window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), far ? 350 : 450);
  }, []);

  const goToOffer = useCallback((from: string) => {
    trackFunnel('activate_click', { from, edited: editedRef.current });
    setRevealOpen(false);
    window.setTimeout(() => document.getElementById('oferta')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  }, []);

  // Tema da página (teste Rosé × Luxury, 2026-12-22): a prévia dela abre no
  // mesmo tema e, se ela trocar depois, a prévia troca junto.
  const [lpTheme, setLpTheme] = useState<LandingTheme>('rose');
  const [frameKey, setFrameKey] = useState(0);
  const syncedThemeRef = useRef<string>('');
  useEffect(() => {
    setLpTheme(getLandingTheme());
    const onChange = (event: Event) => setLpTheme((event as CustomEvent<LandingTheme>).detail);
    window.addEventListener(LANDING_THEME_EVENT, onChange);
    return () => window.removeEventListener(LANDING_THEME_EVENT, onChange);
  }, []);
  useEffect(() => {
    if (!preview) return;
    const key = `${preview.slug}:${lpTheme}`;
    if (syncedThemeRef.current === key) return;
    syncedThemeRef.current = key;
    savePreviewTheme(lpTheme).then((ok) => {
      if (ok) setFrameKey((k) => k + 1);
    });
  }, [preview, lpTheme]);

  const handleSubmit = useCallback(async () => {
    const clean = name.trim().replace(/\s+/g, ' ');
    if (clean.replace(/[^\p{L}]/gu, '').length < 2) {
      setError('Digite seu nome profissional, por exemplo: Fernanda Lima.');
      inputRef.current?.focus();
      return;
    }
    setError(null);
    setBusy(true);
    setCreatingUrl(`${guessSlug(clean) || 'seunome'}.lashagenda.com`);
    setCreating(true);
    trackFunnel('preview_submit');

    try {
      const res = await fetch('/api/preview/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: clean, origin: currentAdOrigin() }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setCreating(false);
        setBusy(false);
        setError(json?.message || 'Não conseguimos criar sua prévia agora. Tente de novo em instantes.');
        trackFunnel('preview_error', { code: json?.code || res.status });
        return;
      }
      const created: FunnelPreview = {
        name: clean,
        slug: json.slug,
        previewCode: json.previewCode,
        expiresAt: json.expiresAt,
        displayUrl: json.displayUrl,
        publicUrl: json.publicUrl,
      };
      setCreatingUrl(created.displayUrl);
      // Já nasce no tema da página (antes do iframe carregar).
      const theme = getLandingTheme();
      if (await savePreviewTheme(theme)) syncedThemeRef.current = `${created.slug}:${theme}`;
      setPreview(created); // monta o iframe por trás da animação
      savePreview(created);
      trackFunnel('preview_created', { reused: Boolean(json.reused) });
      trackPixel('Lead', { content_name: 'Prévia LashAgenda' });
    } catch {
      setCreating(false);
      setBusy(false);
      setError('Sem conexão. Confira sua internet e tente de novo.');
      trackFunnel('preview_error', { code: 'network' });
    }
  }, [name]);

  const handleCreatingDone = useCallback(() => {
    setCreating(false);
    setBusy(false);
    setRevealOpen(true);
    trackFunnel('preview_reveal_open', { from: 'creation' });
  }, []);

  const handleCheckout = useCallback(
    (plan: CaktoPlanKey) => {
      const checkoutUrl = buildCheckoutUrl(plan, preview?.previewCode ?? null);
      if (!checkoutUrl) return; // checkout desligado até a F11 (ver lib/cakto-checkout.ts)
      const value = plan === 'anual' ? CAKTO_ANUAL_PRICE : CAKTO_MENSAL_PRICE;
      trackFunnel('checkout_click', { plan, has_preview: Boolean(preview), edited: editedRef.current });
      trackPixel('AddToCart', { value, currency: 'BRL', content_name: `LashAgenda ${plan === 'anual' ? 'Anual' : 'Mensal'}` });
      window.location.href = checkoutUrl;
    },
    [preview]
  );

  // Teste grátis (2026-12-23): o teste é da prévia dela, então sem prévia o
  // botão leva ao gerador.
  const [trialOpen, setTrialOpen] = useState(false);
  const closeTrial = useCallback(() => setTrialOpen(false), []);
  const handleTrial = useCallback((from: string = 'offer_card') => {
    trackFunnel('trial_open', { from, has_preview: Boolean(preview), edited: editedRef.current });
    if (preview) setTrialOpen(true);
    else focusGenerator();
  }, [preview, focusGenerator]);
  // Da janela da prévia (2026-12-28): fecha a prévia e abre o cadastro do teste.
  const trialFromReveal = useCallback(() => {
    setRevealOpen(false);
    handleTrial('reveal_modal');
  }, [handleTrial]);

  const handleStartOver = useCallback(() => {
    clearPreview();
    setPreview(null);
    setLoadedSlug(null);
    setName('');
    setError(null);
    trackFunnel('preview_start_over');
    window.setTimeout(() => inputRef.current?.focus(), 50);
  }, []);

  const openReveal = useCallback((from: string) => {
    setRevealOpen(true);
    trackFunnel('preview_reveal_open', { from });
  }, []);

  return (
    <div className="lp-lashmenu lp-ss lpv2">
      <div className="lp-top-bar">
        <div className="lp-container">
          <div className="lp-announcement-content">
            <div className="lp-topbar-avatars">
              {AVATARS.map((src, i) => (
                <img key={i} src={src} alt="" className="lp-topbar-avatar" />
              ))}
            </div>
            <div className="lp-topbar-stars">★★★★★</div>
            <span className="lp-announcement-text">
              <strong>4,9/5</strong> · Mais de <strong>{content.socialProofHighlight}</strong> já usam
            </span>
          </div>
        </div>
      </div>

      <main>
        {/* 1. HERO — mesma copy da página de Lash de hoje */}
        <section className="lp-hero-section">
          {content.cornerBadge}
          <LandingThemeToggle />
          <div className="lp-container">
            <div className="lp-hero-grid lp-ss-hero-grid--single">
              <div className="lp-hero-content">
                <div className={`lp-hero-brand-block${content.heroBrandName ? ' lp-hero-brand-block--compact' : ''}`}>
                  <h1 className="lp-hero-brand-h1">
                    {content.heroBrandName ? (
                      <>
                        {content.heroBrandName.prefix}
                        <em>{content.heroBrandName.highlight}</em>
                      </>
                    ) : (
                      <>
                        Lash<em>Agenda</em>
                      </>
                    )}
                  </h1>
                </div>
                <h2 className="lp-hero-title">{content.heroTitle}</h2>
                {/* Subheadline própria desta cópia (2026-12-15): fala do catálogo e
                    do agendamento, e puxa a dor do WhatsApp que a página mostra
                    logo depois. Não usa `content.heroTagline` (texto da original). */}
                <p className="lp-hero-tagline">
                  Seu catálogo com preços e fotos em um link,{' '}
                  <strong className="lp-text-gradient">e a cliente agenda sem te chamar no</strong>{' '}
                  <strong className="lp-text-wine">WhatsApp.</strong>
                </p>
                {content.whatsappPainImage && (
                  <div className="lp-hero-pain-image-wrap">
                    {/* Tabela riscada que vira o catálogo (2026-12-15, só nesta cópia). */}
                    <HeroFlipCard
                      alt="Tabela de preços marcada com X e, no lugar dela, o catálogo no celular"
                      fallbackSrc={content.whatsappPainImage}
                    />
                  </div>
                )}
                {/* "Conheça o LashAgenda…" saiu (2026-12-15): repetia a subheadline. */}
              </div>
              {/* Sem o celular de exemplo (2026-11-18): a primeira vez que ela
                  vê um menu completo é o DELA, na revelação depois do nome. */}
            </div>
          </div>
        </section>

        {/* Para quem é (2026-12-22, pedido da dona): nas duas versões. */}
        <SoloStatement />

        {/* Da galeria ao App: só na versão longa. A curta vai do topo direto
            para o gerador e os planos (2026-12-15). */}
        {long && (
          <>
        {/* Galeria de técnicas: cartões em anel, sem GSAP (2026-12-15). */}
        <Techniques />

        {/* Conversa do WhatsApp: cena de uma dobra inteira (2026-12-15). */}
        <ChatScene />

        {/* "A cliente agenda pelo seu link" (mural animado) e o simulador
            "Agora é a sua vez" saíram em 2026-12-21, a pedido da dona: o
            teste como cliente agora é no carrossel de técnicas, e da
            conversa a página vai direto ao App. */}

        {/* App só seu: abas com as telas reais do app (2026-12-15). */}
        <AppTour />
          </>
        )}

        {/* "Simples assim" saiu desta versão (pedido da dona, 2026-12-15). */}

        {/* GERADOR — no fim da história, logo antes dos planos: depois de ver
            tudo, ela cria o dela (a "surpresa"). Pedido da dona, 2026-12-15. */}
        <section id="criar" className="lp-ss-gen-section lpv2-gen" ref={generatorRef}>
          <div className="lp-container">
            <GeneratorStage>
            <PreviewGenerator
              ref={inputRef}
              preview={preview}
              name={name}
              onNameChange={(v) => {
                setName(v);
                if (error) setError(null);
              }}
              onSubmit={handleSubmit}
              busy={busy}
              error={error}
              onOpenPreview={() => openReveal('generator_link')}
              onActivate={() => goToOffer('generator_card')}
              onStartOver={handleStartOver}
            />
            </GeneratorStage>
          </div>
        </section>


        {/* Edição de um serviço em animação (2026-12-21, pedido da dona): a
            dúvida "dá para mudar depois?" respondida antes dos planos. Nas
            duas versões. */}
        <EditTour />

        {/* 4. OFERTA */}
        <SelfServeOffer
          preview={preview}
          onCheckout={handleCheckout}
          onTrial={TESTE_GRATIS_ATIVO ? () => handleTrial('offer_card') : undefined}
          onOpenPreview={() => openReveal('offer_link')}
        />

        {/* 5. DÚVIDAS (só na versão longa) */}
        {long && <SelfServeFaq />}
      </main>

      <footer className="lp-site-footer">
        <div className="lp-container">
          <div className="lp-footer-brand">
            <span className="lp-footer-logo">
              Lash<em>Agenda</em>
            </span>
            <span className="lp-footer-tagline">Catálogo e agendamento para Lash Designers</span>
            <a
              className="lp-ss-footer-help"
              href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent('Oi! Estou na página do LashAgenda e fiquei com uma dúvida')}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackFunnel('help_whatsapp_click')}
            >
              Ficou com dúvida? Fale com a gente
            </a>
            <span className="lp-footer-copy">© 2026 · Todos os direitos reservados</span>
          </div>
        </div>
      </footer>

      {/* Barra fixa (celular) */}
      <div className={`lp-ss-sticky${stickyVisible && !creating && !revealOpen ? ' is-visible' : ''}`} aria-hidden={!stickyVisible}>
        <button
          type="button"
          className="lp-btn lp-btn--primary lp-ss-btn-block"
          onClick={() => (preview ? goToOffer('sticky_bar') : focusGenerator())}
          tabIndex={stickyVisible ? 0 : -1}
        >
          {preview ? 'Publicar meu catálogo' : '✨ Criar meu catálogo grátis'}
        </button>
      </div>

      <CreatingOverlay
        theme={lpTheme}
        open={creating}
        displayUrl={creatingUrl}
        ready={Boolean(preview && loadedSlug === preview.slug)}
        onDone={handleCreatingDone}
      />

      <PreviewRevealModal
        preview={preview}
        isOpen={revealOpen}
        onClose={() => setRevealOpen(false)}
        onActivate={() => goToOffer('reveal_modal')}
        onTrial={TESTE_GRATIS_ATIVO ? trialFromReveal : undefined}
        onLoaded={() => preview && setLoadedSlug(preview.slug)}
        frameKey={frameKey}
      />

      <TrialModal preview={preview} open={trialOpen} onClose={closeTrial} />
    </div>
  );
}
