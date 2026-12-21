'use client';

import React, { useEffect, useRef, useState } from 'react';
import { RevealTitle } from './RevealTitle';
import { StatusBar } from './AppTour';

/** "Mudar preço ou foto? Leva segundos." (2026-12-21, pedido da dona) — a
 *  dúvida mais comum das leads é se dá para editar depois. Uma dobra
 *  inteira, logo depois do gerador (nas duas versões da página), com um
 *  celular maior mostrando a edição de um serviço:
 *
 *    editor (modo edição) → toque em "Editar" no Volume Brasileiro → sobe a
 *    janela de edição → o nome vira "Brasileiro Premium" → o preço vai de
 *    150 para 170 → a foto é trocada → "Salvar Alterações" → o cartão muda
 *    e aparece "✅ Procedimento salvo!" (no editor real esse botão já salva;
 *    o toque extra em "SALVAR" saiu em 2026-12-21) → o catálogo como a
 *    cliente vê, com o cartão novo em destaque.
 *
 *  As telas são uma cópia visual do editor (`ProcedureGrid` no modo edição,
 *  `ProcedureModal`, `VisualEditorBottomBar`) e do mosaico do catálogo,
 *  desenhadas com o CSS da landing (bloco 19 de `landing-v2.css`): as
 *  classes reais do catálogo perdem para o "zera tudo" da landing
 *  (`.lp-lashmenu *` em `landing-lpb.css`).
 *
 *  A cena é CSS (uma linha do tempo de 18 s, em loop, com legenda das etapas). Só começa quando o
 *  aparelho está quase todo na tela (85%, como na seção do App) e pausa se
 *  ele sair desse ponto. Com "reduzir movimento", fica parada no resultado
 *  final (o catálogo já editado). */

const DESIGN_W = 390;
const BEZEL = 6;
const SEEN_RATIO = 0.85;

const TILES = [
  { name: 'Volume Brasileiro', photo: 'volume-brasileiro', price: 150, time: '1h30', cat: 'Extensão de Cílios' },
  { name: 'Clássico Fio a Fio', photo: 'classico-fio-a-fio', price: 120, time: '1h30', cat: 'Extensão de Cílios' },
  { name: 'Volume Russo', photo: 'volume-russo', price: 190, time: '2h', cat: 'Extensão de Cílios' },
  { name: 'Lash Lifting', photo: 'lash-lifting', price: 120, time: '1h', cat: 'Lash Lifting' },
];
const EDITED = { name: 'Brasileiro Premium', photo: 'mega-volume', price: 170 };

const photo = (name: string) => `/landing/mural/${name}.webp`;

export function EditTour() {
  const phoneRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.8);
  const [visible, setVisible] = useState(false);
  const [run, setRun] = useState(false);

  // Começa na primeira vez que o aparelho aparece quase inteiro; pausa fora.
  useEffect(() => {
    const el = phoneRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        const seen = entry.isIntersecting && entry.intersectionRatio >= SEEN_RATIO;
        setVisible(seen);
        if (seen && window.matchMedia('(prefers-reduced-motion: no-preference)').matches) setRun(true);
      },
      { threshold: [0, 0.25, 0.5, 0.75, SEEN_RATIO, 1] }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // A tela de design (390×844) é encolhida para a largura do aparelho.
  useEffect(() => {
    const el = phoneRef.current;
    if (!el) return;
    const measure = () => setScale((el.clientWidth - BEZEL * 2) / DESIGN_W);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section className="lpv2-edit">
      <div className="lp-container lpv2-edit-grid">
        <div className="lpv2-edit-head">
          <RevealTitle
            className="lpv2-edit-title"
            parts={[{ text: 'Mudar preço ou foto?', br: true }, { text: 'Leva segundos.', hl: 'mark' }]}
          />
          <p>Você mesma edita, pelo celular, quando quiser.</p>
        </div>

        <div className="lpv2-edit-phone">
          <div
            ref={phoneRef}
            className="lp-mockup-modal-phone lpv2-tour-frame lpv2-edit-frame"
            style={{ padding: BEZEL }}
            role="img"
            aria-label="Animação: a profissional edita o nome, o preço e a foto de um serviço e salva; o catálogo já aparece atualizado para a cliente."
          >
            <div className="lp-mockup-modal-screen lpv2-tour-screen" aria-hidden="true">
              <div
                className="lpv2-ed"
                data-run={run || undefined}
                data-paused={(run && !visible) || undefined}
                style={{ transform: `scale(${scale})` }}
              >
                <EditScene />
                <StatusBar />
              </div>
            </div>
          </div>
        </div>

        {/* Legenda das etapas (2026-12-21, pedido da dona), com o mesmo visual
            dos tutoriais do app: pulsa na troca, número na bolinha, pontinhos
            de progresso e ✓ no fim. Roda junto com a cena (mesmo loop). */}
        <div
          className="lpv2-edcap"
          data-run={run || undefined}
          data-paused={(run && !visible) || undefined}
          aria-hidden="true"
        >
          <div className="lpv2-edcap-dots">
            <i className="lpv2-edcap-dot lpv2-edcap-dot--1" />
            <i className="lpv2-edcap-dot lpv2-edcap-dot--2" />
            <i className="lpv2-edcap-dot lpv2-edcap-dot--3" />
            <i className="lpv2-edcap-dot lpv2-edcap-dot--4" />
          </div>
          <div className="lpv2-edcap-box">
            <p className="lpv2-edcap-item lpv2-edcap-item--1">
              <b className="lpv2-edcap-num">1</b>
              Toque em Editar
            </p>
            <p className="lpv2-edcap-item lpv2-edcap-item--2">
              <b className="lpv2-edcap-num">2</b>
              Troque nome e preço
            </p>
            <p className="lpv2-edcap-item lpv2-edcap-item--3">
              <b className="lpv2-edcap-num">3</b>
              Troque a foto
            </p>
            <p className="lpv2-edcap-item lpv2-edcap-item--4">
              <b className="lpv2-edcap-num">4</b>
              Salve. Pronto!
            </p>
            <p className="lpv2-edcap-item lpv2-edcap-item--fim">
              <b className="lpv2-edcap-num is-fim">✓</b>
              A cliente já vê a mudança
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/** A tela, em pixels de design (390×844). */
function EditScene() {
  return (
    <div className="lpv2-ed-screen">
      <div className="lpv2-ed-status lpv2-ed-editui">
        <i /> Edição Ativa
      </div>
      <div className="lpv2-ed-client">👀 Como a cliente vê</div>

      {/* Cabeçalho da seção de serviços do catálogo (`ProcedureGrid`,
          mosaico): etiqueta, título, filtros e contador (sem as pílulas
          Mosaico/Clássico, a pedido da dona, para ficar mais limpo). */}
      <header className="lpv2-ed-header">
        <div className="lpv2-ed-etq">
          <span className="lpv2-ed-etq-text">Catálogo de Procedimentos</span>
        </div>
        <h4 className="lpv2-ed-title">
          Escolha o seu <em>estilo</em>
        </h4>
        <span className="lpv2-ed-sub">
          <span className="lpv2-ed-editui">Segure e arraste um card pra reordenar.</span>
          <span className="lpv2-ed-client-sub">Toque nos Cards para ver detalhes, tempo e valores.</span>
        </span>
      </header>
      <div className="lpv2-ed-chips">
        <span className="lpv2-ed-chip lpv2-ed-chip--on">Todos (4)</span>
        <span className="lpv2-ed-chip">Extensão de Cílios (3)</span>
        <span className="lpv2-ed-chip">Lash Lifting (1)</span>
      </div>
      <span className="lpv2-ed-count">Mostrando 4 procedimentos</span>

      <div className="lpv2-ed-grid">
        {TILES.map((tile, i) => (
          <div key={tile.name} className={`lpv2-ed-tile${i === 0 ? ' lpv2-ed-target' : ''}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo(tile.photo)} alt="" loading="lazy" decoding="async" />
            {i === 0 && (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="lpv2-ed-new" src={photo(EDITED.photo)} alt="" loading="lazy" decoding="async" />
            )}
            <span className="lpv2-ed-scrim" />
            <div className="lpv2-ed-tile-body">
              <span className="lpv2-ed-cat">{tile.cat}</span>
              {i === 0 ? (
                <span className="lpv2-ed-swap">
                  <b className="lpv2-ed-old">{tile.name}</b>
                  <b className="lpv2-ed-new">{EDITED.name}</b>
                </span>
              ) : (
                <b>{tile.name}</b>
              )}
              <span className="lpv2-ed-meta">
                {i === 0 ? (
                  <span className="lpv2-ed-swap">
                    <em className="lpv2-ed-old">R$ {tile.price}</em>
                    <em className="lpv2-ed-new">R$ {EDITED.price}</em>
                  </span>
                ) : (
                  <em>R$ {tile.price}</em>
                )}
                <small>{tile.time}</small>
              </span>
            </div>
            <div className="lpv2-ed-bar lpv2-ed-editui">
              <span className="lpv2-ed-btn">
                ✏️ Editar
                {i === 0 && <span className="lpv2-ed-tap lpv2-ed-tap--1" />}
              </span>
              <span className="lpv2-ed-btn">🗑️</span>
            </div>
          </div>
        ))}
      </div>

      <div className="lpv2-ed-bottom lpv2-ed-editui">
        <span className="lpv2-ed-round">↩️</span>
        <span className="lpv2-ed-round">↪️</span>
        <span className="lpv2-ed-round">🌸</span>
        <span className="lpv2-ed-round">🔲</span>
        <span className="lpv2-ed-round">👁️</span>
        <span className="lpv2-ed-save">
          💾 SALVAR
        </span>
      </div>

      <div className="lpv2-ed-toast">✅ Procedimento salvo!</div>

      <div className="lpv2-ed-dim" />
      <div className="lpv2-ed-sheet">
        <div className="lpv2-ed-banner">
          ✏️ Editar:{' '}
          <span className="lpv2-ed-swap">
            <span className="lpv2-ed-old">{TILES[0].name}</span>
            <span className="lpv2-ed-new">{EDITED.name}</span>
          </span>
        </div>
        <div className="lpv2-ed-form">
          <span className="lpv2-ed-label">Nome do serviço *</span>
          <span className="lpv2-ed-input lpv2-ed-input--name">
            <span className="lpv2-ed-old lpv2-ed-sel">{TILES[0].name}</span>
            <span className="lpv2-ed-type">{EDITED.name}</span>
            <span className="lpv2-ed-tap lpv2-ed-tap--2" />
          </span>

          <span className="lpv2-ed-label">Preço (R$)</span>
          <span className="lpv2-ed-input lpv2-ed-input--price">
            <span className="lpv2-ed-old lpv2-ed-sel">{TILES[0].price}</span>
            <span className="lpv2-ed-type">{EDITED.price}</span>
            <span className="lpv2-ed-tap lpv2-ed-tap--3" />
          </span>

          <span className="lpv2-ed-label">Foto do serviço</span>
          <span className="lpv2-ed-photo-row">
            <span className="lpv2-ed-thumb">
              <span className="lpv2-ed-thumb-in">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo(TILES[0].photo)} alt="" loading="lazy" decoding="async" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="lpv2-ed-new" src={photo(EDITED.photo)} alt="" loading="lazy" decoding="async" />
              </span>
              <span className="lpv2-ed-tap lpv2-ed-tap--4" />
            </span>
            <span className="lpv2-ed-hint">Toque na foto para trocar</span>
          </span>
        </div>
        <div className="lpv2-ed-actions">
          <span className="lpv2-ed-cancel">Cancelar</span>
          <span className="lpv2-ed-confirm">
            💾 Salvar Alterações
            <span className="lpv2-ed-tap lpv2-ed-tap--5" />
          </span>
        </div>
      </div>
    </div>
  );
}
