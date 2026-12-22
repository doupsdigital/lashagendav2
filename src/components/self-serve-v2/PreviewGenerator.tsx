'use client';

import React, { forwardRef, useEffect, useRef, useState } from 'react';
import { CAKTO_ANUAL_PRICE, CAKTO_MENSAL_PRICE, priceLabel } from '@/lib/pricing';
import { PLANOS_NA_PAGINA } from '@/lib/planos-na-pagina';
import { firstName, formatHoursMinutes, guessSlug, useRemaining, type FunnelPreview } from './funnel';

interface PreviewGeneratorProps {
  preview: FunnelPreview | null;
  name: string;
  onNameChange: (value: string) => void;
  onSubmit: () => void;
  busy: boolean;
  error: string | null;
  onOpenPreview: () => void;
  onActivate: () => void;
  onStartOver: () => void;
}

const SparkleIcon = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 2l1.9 5.6L19.5 9.5l-5.6 1.9L12 17l-1.9-5.6L4.5 9.5l5.6-1.9L12 2zm7 11l.95 2.55L22.5 16.5l-2.55.95L19 20l-.95-2.55L15.5 16.5l2.55-.95L19 13z" />
  </svg>
);

const TITLE_WORDS = ['Veja', 'o', 'seu', 'catálogo', 'pronto', 'agora'];

/** Nomes que se escrevem sozinhos na capa enquanto ela não digita. */
const DEMO_NAMES = ['Fernanda Lima', 'Juliana Reis', 'Camila Duarte'];

/** A capa do catálogo com o nome dela, AO VIVO (2026-12-15, só em
 *  `/lash-nova`; ideia da versão experimental, onde o nome digitado
 *  aparecia no catálogo na hora). Mesma composição da capa de verdade
 *  (`HeaderCover`: foto padrão de lash, "STUDIO" e o nome) e o link
 *  provável (`guessSlug`, o mesmo recorte do servidor).
 *  - Antes de ela digitar: um nome de exemplo se escreve e se apaga
 *    sozinho, só enquanto a capa está na tela — convida a digitar.
 *  - Quando ela digita: mostra o nome dela, letra a letra, na hora.
 *  Com "reduzir movimento" (ou sem JS), o exemplo fica parado. */
function CoverPreview({ name }: { name: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [demo, setDemo] = useState(DEMO_NAMES[0]);
  const [visible, setVisible] = useState(false);
  const typed = name.trim();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.3 });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Escreve, espera, apaga, troca de nome. Para quando ela digita ou sai da tela.
  useEffect(() => {
    if (typed || !visible || !window.matchMedia('(prefers-reduced-motion: no-preference)').matches) return;
    let timer = 0;
    let index = 0;
    let length = 0;
    let deleting = false;
    setDemo('');
    const tick = () => {
      const full = DEMO_NAMES[index];
      if (!deleting) {
        length += 1;
        setDemo(full.slice(0, length));
        if (length >= full.length) {
          deleting = true;
          timer = window.setTimeout(tick, 1700);
          return;
        }
        timer = window.setTimeout(tick, 85);
      } else {
        length -= 1;
        setDemo(full.slice(0, length));
        if (length <= 0) {
          deleting = false;
          index = (index + 1) % DEMO_NAMES.length;
          timer = window.setTimeout(tick, 350);
          return;
        }
        timer = window.setTimeout(tick, 35);
      }
    };
    timer = window.setTimeout(tick, 500);
    return () => {
      window.clearTimeout(timer);
      setDemo(DEMO_NAMES[0]);
    };
  }, [typed, visible]);

  const shown = typed || demo;
  const slug = guessSlug(typed || demo) || 'seunome';
  return (
    <div ref={ref} className="lpv2-cover-wrap" aria-hidden="true" data-typed={typed ? '' : undefined}>
      <div className="lpv2-cover">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/landing/capa-faixa.webp" alt="" width={800} height={364} loading="lazy" decoding="async" />
        <div className="lpv2-cover-text">
          <span className="lpv2-cover-studio">
            Studio <i />
          </span>
          <span className="lpv2-cover-name">
            {shown}
            <span className="lpv2-caret" />
          </span>
        </div>
      </div>
      <p className="lpv2-cover-url">
        <span>{slug}</span>.lashagenda.com
      </p>
    </div>
  );
}

/** Bloco "Veja o SEU menu pronto" da página `/lash` (2026-11-17). Dois
 *  estados: formulário (só o nome) e, depois de gerada, o card da prévia
 *  dela com o link e os 2 próximos passos. `ref` vai no input, pra outros
 *  CTAs da página poderem focar o campo. */
export const PreviewGenerator = forwardRef<HTMLInputElement, PreviewGeneratorProps>(function PreviewGenerator(
  { preview, name, onNameChange, onSubmit, busy, error, onOpenPreview, onActivate, onStartOver },
  inputRef
) {
  const remaining = useRemaining(preview?.expiresAt, 30_000);

  if (preview) {
    return (
      <div className="lp-ss-gen-card lp-ss-gen-card--dark lp-ss-gen-card--ready">
        <p className="lp-ss-gen-kicker">✨ Seu catálogo está pronto</p>
        <h2 className="lp-ss-gen-title">
          Ficou lindo, <em>{firstName(preview.name)}</em>!
        </h2>
        <div className="lp-ss-link-pill" aria-label="Seu link">
          <span className="lp-ss-link-dot" aria-hidden="true" />
          {preview.displayUrl}
        </div>
        {remaining !== null && remaining > 0 && (
          <p className="lp-ss-gen-timer">
            Prévia guardada por mais <strong>{formatHoursMinutes(remaining)}</strong>
          </p>
        )}
        <div className="lp-ss-gen-actions">
          <button type="button" className="lp-btn lp-btn--primary lp-ss-btn-block lp-tier-cta-pulse" onClick={onActivate}>
            Ativar meu catálogo
          </button>
          <button type="button" className="lp-ss-btn-ghost" onClick={onOpenPreview}>
            Ver meu catálogo de novo
          </button>
        </div>
        <button type="button" className="lp-ss-text-link" onClick={onStartOver}>
          Criar com outro nome
        </button>
      </div>
    );
  }

  return (
    <form
      className="lp-ss-gen-card lp-ss-gen-card--dark"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      noValidate
    >
      <p className="lp-ss-gen-kicker">Grátis · Leva 10 segundos</p>
      {/* Palavra por palavra quando o palco acende (`GeneratorStage`). */}
      <h2 className="lp-ss-gen-title lpv2-gen-title">
        {TITLE_WORDS.map((word, i) => (
          <React.Fragment key={i}>
            <span className="lpv2-w" style={{ '--i': i } as React.CSSProperties}>
              <span>{i === 2 ? <em>{word}</em> : word}</span>
            </span>{' '}
          </React.Fragment>
        ))}
      </h2>
      <p className="lp-ss-gen-sub">É só digitar seu nome. A gente monta o resto e você vê na hora como fica.</p>

      <CoverPreview name={name} />

      <label className="lp-ss-field" htmlFor="lp-ss-name">
        <span className="lp-ss-field-label">Seu nome profissional</span>
        <input
          ref={inputRef}
          id="lp-ss-name"
          type="text"
          inputMode="text"
          autoComplete="name"
          autoCapitalize="words"
          enterKeyHint="go"
          maxLength={60}
          placeholder="Ex.: Fernanda Lima"
          value={name}
          onChange={(e) => onNameChange(e.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'lp-ss-name-error' : 'lp-ss-name-help'}
          disabled={busy}
        />
      </label>
      {error ? (
        <p id="lp-ss-name-error" className="lp-ss-field-error" role="alert">
          {error}
        </p>
      ) : (
        <p id="lp-ss-name-help" className="lp-ss-field-help">
          É assim que vai aparecer no seu catálogo. Dá pra mudar depois.
        </p>
      )}

      <button type="submit" className="lp-btn lp-btn--primary lp-ss-btn-block" disabled={busy}>
        {SparkleIcon}
        {busy ? 'Criando seu catálogo…' : 'Criar meu catálogo grátis'}
      </button>

      <ul className="lp-ss-trust" aria-label="Sem compromisso">
        <li>Sem cadastro</li>
        <li>Sem cartão</li>
        <li>Prévia por 24h</li>
      </ul>
      {/* Preço dito antes da prévia (2026-12-21, análise do dia 1 da campanha):
          "grátis" é a prévia; para atender clientes é pago. Sem surpresa no "Ativar". */}
      <p className="lp-ss-gen-price">
        {/* Frase segue a chave de planos da página (`lib/planos-na-pagina.ts`). */}
        {PLANOS_NA_PAGINA === 'plano-anual' ? (
          <>Depois, para atender suas clientes: <strong>{priceLabel(CAKTO_ANUAL_PRICE)} por ano</strong> (R$ {(CAKTO_ANUAL_PRICE / 12).toFixed(2).replace('.', ',')} por mês), com 30 dias de garantia.</>
        ) : PLANOS_NA_PAGINA === 'plano-mensal' ? (
          <>Depois, para atender suas clientes: <strong>{priceLabel(CAKTO_MENSAL_PRICE)}/mês</strong>, com 30 dias de garantia.</>
        ) : (
          <>Depois, para atender suas clientes: a partir de <strong>{priceLabel(CAKTO_MENSAL_PRICE)}/mês</strong>, com 30 dias de garantia.</>
        )}
      </p>
    </form>
  );
});
