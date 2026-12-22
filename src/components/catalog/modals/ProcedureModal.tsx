'use client';

import React, { useEffect, useRef, useState } from 'react';
import type { ProcedureItem, ProcedureVariation } from '@/types/catalog';
import { formatCurrencyBRL } from '@/lib/format';
import { parsePriceLabel } from '@/lib/service-format';
import { useFilePickerFallback } from '@/lib/use-file-picker-fallback';
import { isKnownInAppBrowser } from '@/lib/in-app-browser';

type ProcForm = ProcedureItem & { maintenance?: string; visualEffect?: string };

const DURATION_HOUR_OPTIONS = [0, 1, 2, 3, 4, 5, 6];
const DURATION_MINUTE_OPTIONS = [0, 15, 30, 45];

/** Seletor de duração (horas + minutos), sem estado próprio: o valor vem
 *  sempre do serviço/variação. Uma duração fora das opções (ex.: 50 min de um
 *  serviço antigo) entra como opção extra em vez de sumir do seletor. */
export function DurationSelect({ value, onChange }: { value: number; onChange: (minutes: number) => void }) {
  const hours = Math.floor((value || 0) / 60);
  const minutes = (value || 0) % 60;
  const hourOptions = DURATION_HOUR_OPTIONS.includes(hours) ? DURATION_HOUR_OPTIONS : [...DURATION_HOUR_OPTIONS, hours];
  const minuteOptions = DURATION_MINUTE_OPTIONS.includes(minutes)
    ? DURATION_MINUTE_OPTIONS
    : [...DURATION_MINUTE_OPTIONS, minutes].sort((a, b) => a - b);
  return (
    <div className="lm-duration-select">
      <select
        className="lm-form-select"
        aria-label="Horas"
        value={hours}
        onChange={(e) => onChange(Number(e.target.value) * 60 + minutes)}
      >
        {hourOptions.map((h) => (
          <option key={h} value={h}>
            {h}h
          </option>
        ))}
      </select>
      <select
        className="lm-form-select"
        aria-label="Minutos"
        value={minutes}
        onChange={(e) => onChange(hours * 60 + Number(e.target.value))}
      >
        {minuteOptions.map((m) => (
          <option key={m} value={m}>
            {m}min
          </option>
        ))}
      </select>
    </div>
  );
}

/** Linha com chave liga/desliga (botão, não checkbox: o CSS dos campos do
 *  editor estica qualquer `input` para 100% da largura). */
export function SwitchRow({
  label,
  hint,
  checked,
  disabled = false,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      className={`lm-switch-row${checked ? ' is-on' : ''}`}
      onClick={() => onChange(!checked)}
    >
      <span className="lm-switch-row__text">
        <span className="lm-switch-row__label">{label}</span>
        {hint && <span className="lm-switch-row__hint">{hint}</span>}
      </span>
      <span className="lm-switch" aria-hidden="true">
        <span className="lm-switch__knob" />
      </span>
    </button>
  );
}

const MAX_EXTRA_PHOTOS = 2;

/** Preço do serviço (número) → texto do campo com máscara ("R$ 150,00"). */
export function priceToInput(price: number | null | undefined): string {
  return typeof price === 'number' ? formatCurrencyBRL(String(Math.round(price * 100))) : '';
}

/** Texto digitado no campo de preço → número (vazio = `null`, sob consulta). */
export function inputToPrice(text: string): number | null {
  const masked = formatCurrencyBRL(text);
  return masked ? parsePriceLabel(masked).price : null;
}

interface ProcedureModalProps {
  procForm: ProcForm;
  setProcForm: React.Dispatch<React.SetStateAction<ProcForm>>;
  editingProcIndex: number | null;
  safeCategories: string[];
  procFormError: string;
  setProcFormError: (msg: string) => void;
  onOpenAddCatModal?: () => void;
  onFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  /** Fotos extras do procedimento (pedido real, 2026-10-22), opcional — no
   *  máx. `MAX_EXTRA_PHOTOS`. Mesmo mecanismo de upload da foto principal
   *  (`onFileUpload`), só que escreve em `procForm.extra_photos[index]` em
   *  vez de `procForm.image_url` (ver `VisualEditorModals.tsx`). */
  onFileUploadExtra?: (e: React.ChangeEvent<HTMLInputElement>, index: number) => void;
  /** Qual quadrado de foto está com upload em andamento agora (pedido real,
   *  2026-10-22) — 'main' pra foto principal, índice pra foto extra, null
   *  pra nenhuma. Mostra um spinner centralizado no quadrado certo. */
  uploadingProcSlot?: 'main' | number | null;
  onSaveProcedure: (proc: ProcedureItem, index: number | null) => void;
  onClose: () => void;
}

export const ProcedureModal: React.FC<ProcedureModalProps> = ({
  procForm,
  setProcForm,
  editingProcIndex,
  safeCategories,
  procFormError,
  setProcFormError,
  onOpenAddCatModal,
  onFileUpload,
  onFileUploadExtra,
  uploadingProcSlot = null,
  onSaveProcedure,
  onClose,
}) => {
  // Variações (F3.3): editadas dentro do próprio serviço; ids novos são
  // provisórios até salvar (o servidor devolve os reais).
  const variations = procForm.variations || [];
  const setVariations = (next: ProcedureVariation[]) => setProcForm((prev) => ({ ...prev, variations: next }));
  const updateVariation = (index: number, patch: Partial<ProcedureVariation>) =>
    setVariations(variations.map((v, i) => (i === index ? { ...v, ...patch } : v)));
  const moveVariation = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= variations.length) return;
    const next = [...variations];
    [next[index], next[target]] = [next[target], next[index]];
    setVariations(next);
  };
  const addVariation = () =>
    setVariations([
      ...variations,
      {
        id: `nova-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: '',
        duration_minutes: procForm.duration_minutes || 60,
        price: procForm.price,
      },
    ]);
  const { showStuckHint, copied, handleLabelClick, handleChange: handleFileChange, copyPageLink } = useFilePickerFallback(onFileUpload);
  // Quantas linhas de foto extra já estão reveladas — uma por clique em
  // "+ Adicionar mais fotos" (pedido real, 2026-10-22: mesmo formato da
  // linha principal, reveladas uma de cada vez, não todas de uma vez).
  // Começa já mostrando as linhas de fotos que o procedimento já tem
  // salvas, pra reabrir pra editar não esconder o que já foi configurado.
  const [extraRowCount, setExtraRowCount] = useState(() => procForm.extra_photos?.length || 0);
  // Bug real, 2026-10-22: `procForm` chega aqui ainda desatualizado no 1º
  // render (o componente pai, `VisualEditorModals.tsx`, só corrige o
  // `procForm` dele num `useEffect` que roda 1 ciclo DEPOIS de abrir pra
  // editar) — o `useState` lazy acima então calculava `extraRowCount` a
  // partir do procedimento ERRADO (o que estava sendo editado antes) e
  // nunca mais corrigia. `procForm.id` é o sinal confiável de "é outro
  // procedimento de verdade" (também chega desatualizado no 1º render,
  // mas muda de novo quando o pai corrige — refazendo este efeito).
  useEffect(() => {
    setExtraRowCount(procForm.extra_photos?.length || 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [procForm.id]);
  const extraSlot0 = useFilePickerFallback((e) => onFileUploadExtra?.(e, 0));
  const extraSlot1 = useFilePickerFallback((e) => onFileUploadExtra?.(e, 1));
  const extraSlotPickers = [extraSlot0, extraSlot1];

  // Indicador de rolagem próprio (pedido real, 2026-10-22: "quero que ela
  // apareça sempre") — a barra de rolagem NATIVA do navegador, mesmo
  // estilizada via `::-webkit-scrollbar`, costuma ficar escondida até o
  // toque de rolagem na maioria dos navegadores mobile (comportamento do
  // sistema, não dá pra forçar só com CSS). Esse indicador é desenhado à
  // mão (recalcula posição/altura a cada scroll), então fica visível o
  // tempo todo, de verdade.
  const scrollRef = useRef<HTMLDivElement>(null);
  const [scrollThumb, setScrollThumb] = useState<{ show: boolean; topPct: number; heightPct: number }>({
    show: false,
    topPct: 0,
    heightPct: 100,
  });

  // Bug real, 2026-10-22: chamar `setScrollThumb` incondicionalmente aqui,
  // combinado com o `useEffect` sem dependências logo abaixo (que roda
  // depois de QUALQUER render), criava um loop infinito — cada
  // `setScrollThumb` gera um objeto novo, dispara um re-render, que
  // dispara o efeito de novo, pra sempre ("Maximum update depth
  // exceeded" nos logs, travando o navegador e derrubando até o
  // "Salvar"). Correção: usa a forma funcional do `setState` pra comparar
  // com o valor ATUAL antes de decidir se precisa atualizar — só troca o
  // estado (e permite nova renderização) quando o número de verdade mudou.
  const updateScrollThumb = () => {
    const el = scrollRef.current;
    if (!el) return;
    const { scrollTop, scrollHeight, clientHeight } = el;

    setScrollThumb((prev) => {
      if (scrollHeight <= clientHeight + 1) {
        return prev.show ? { show: false, topPct: 0, heightPct: 100 } : prev;
      }
      const heightPct = Math.max(12, (clientHeight / scrollHeight) * 100);
      const maxTopPct = 100 - heightPct;
      const topPct = (scrollTop / (scrollHeight - clientHeight)) * maxTopPct;
      const changed = !prev.show || Math.abs(prev.topPct - topPct) > 0.1 || Math.abs(prev.heightPct - heightPct) > 0.1;
      return changed ? { show: true, topPct, heightPct } : prev;
    });
  };

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.addEventListener('scroll', updateScrollThumb);
    window.addEventListener('resize', updateScrollThumb);
    return () => {
      el.removeEventListener('scroll', updateScrollThumb);
      window.removeEventListener('resize', updateScrollThumb);
    };
  }, []);

  // Recalcula depois de QUALQUER re-render (ex: adicionar/remover linha de
  // foto extra muda a altura do conteúdo) — sem lista de dependências de
  // propósito, é só uma medição de DOM, barata o suficiente pra rodar
  // sempre.
  useEffect(() => {
    updateScrollThumb();
  });

  // Remove só a foto, mantendo a linha visível (volta pro estado vazio com
  // o "+") — pedido real, 2026-10-22, "relacionado à foto em si".
  const removeExtraPhoto = (index: number) => {
    setProcForm((prev) => ({
      ...prev,
      extra_photos: (prev.extra_photos || []).filter((_, i) => i !== index),
    }));
  };

  // Recolhe a última linha de foto extra revelada — remove a linha inteira
  // (não só a foto), e o link "+ Adicionar mais fotos" volta a aparecer.
  const retractLastExtraRow = (index: number) => {
    setExtraRowCount((c) => Math.max(0, c - 1));
    removeExtraPhoto(index);
  };

  return (
    <div className="lm-modal-card lm-modal-card--procedure">
      <h3 className="lm-modal-title lm-modal-title--banner">
        {editingProcIndex !== null ? `✏️ Editar: ${procForm.title || 'Procedimento'}` : '➕ Criar Novo Procedimento'}
      </h3>

      {/* Wrapper próprio de scroll (pedido real, 2026-10-22 — "vazou" por
       *  baixo dos botões no celular). `.lm-modal-card` sozinho (scroll +
       *  `position: sticky` no rodapé) é o padrão dos outros modais, mas
       *  só este aqui tem conteúdo longo o suficiente pra realmente rolar
       *  — por segurança, vira um container flex de verdade (título fixo
       *  em cima, rodapé fixo embaixo, só o meio rola), que não depende de
       *  sticky dentro de overflow:auto (mais sensível a quirks de mobile
       *  com toolbar dinâmica). */}
      <div className="lm-modal-scroll-wrap">
      {scrollThumb.show && (
        <div className="lm-modal-scroll-track" aria-hidden="true">
          <div
            className="lm-modal-scroll-thumb"
            style={{ top: `${scrollThumb.topPct}%`, height: `${scrollThumb.heightPct}%` }}
          />
        </div>
      )}
      <div className="lm-modal-scroll" ref={scrollRef}>
      <div className="lm-form-group">
        <label>NOME DO SERVIÇO *</label>
        <input
          type="text"
          value={procForm.title}
          onChange={(e) => setProcForm({ ...procForm, title: e.target.value })}
          placeholder="Clássico Fio a Fio"
        />
      </div>

      <div className="lm-form-group">
        <label>PREÇO (R$)</label>
        <input
          type="text"
          inputMode="decimal"
          value={priceToInput(procForm.price)}
          onChange={(e) => setProcForm({ ...procForm, price: inputToPrice(e.target.value) })}
          placeholder="Vazio = Sob consulta"
        />
        <SwitchRow
          label="Mostrar “A partir de”"
          hint={procForm.price === null ? 'Sem preço, o catálogo mostra “Sob consulta”.' : `Fica “A partir de ${priceToInput(procForm.price)}”.`}
          checked={procForm.price !== null && Boolean(procForm.price_from)}
          disabled={procForm.price === null}
          onChange={(checked) => setProcForm({ ...procForm, price_from: checked })}
        />
      </div>

      <div className="lm-form-group">
        <label>DURAÇÃO *</label>
        {/* Seletores em vez de texto livre — evita qualquer duração "torta"
         *  chegar na agenda (achado real, 2026-09-28: campo de texto
         *  atrapalhava a leitura de tempo). `duration` (o texto de exibição
         *  no catálogo) e `duration_minutes` (o que o agendamento automático
         *  usa) são sempre derivados juntos daqui — nunca mais digitados
         *  separadamente. */}
        <DurationSelect
          value={procForm.duration_minutes || 0}
          onChange={(minutes) => setProcForm({ ...procForm, duration_minutes: minutes })}
        />
      </div>

      <div className="lm-form-group">
        <label>OPÇÕES DO SERVIÇO (OPCIONAL)</label>
        <p className="lm-field-hint">
          Ex.: Manutenção “Fio a fio” e “Volume”. A cliente escolhe uma ao agendar, cada uma com a própria duração e preço.
        </p>
        {variations.map((v, i) => (
          <div className="lm-variation" key={v.id}>
            <div className="lm-variation__top">
              <input
                type="text"
                value={v.name}
                maxLength={80}
                aria-label={`Nome da opção ${i + 1}`}
                placeholder="Nome da opção"
                onChange={(e) => updateVariation(i, { name: e.target.value })}
              />
              <div className="lm-variation__actions">
                <button type="button" aria-label="Subir opção" disabled={i === 0} onClick={() => moveVariation(i, -1)}>
                  ↑
                </button>
                <button
                  type="button"
                  aria-label="Descer opção"
                  disabled={i === variations.length - 1}
                  onClick={() => moveVariation(i, 1)}
                >
                  ↓
                </button>
                <button
                  type="button"
                  aria-label="Remover opção"
                  className="lm-variation__remove"
                  onClick={() => setVariations(variations.filter((_, j) => j !== i))}
                >
                  ✕
                </button>
              </div>
            </div>
            <div className="lm-variation__bottom">
              <DurationSelect value={v.duration_minutes} onChange={(minutes) => updateVariation(i, { duration_minutes: minutes })} />
              <input
                type="text"
                inputMode="decimal"
                aria-label={`Preço da opção ${i + 1}`}
                value={priceToInput(v.price)}
                placeholder="Sob consulta"
                onChange={(e) => updateVariation(i, { price: inputToPrice(e.target.value) })}
              />
            </div>
          </div>
        ))}
        <button type="button" className="lm-btn-add-cat-inline" onClick={addVariation}>
          + Adicionar opção
        </button>
      </div>

      <div className="lm-form-group">
        <SwitchRow
          label="Mostrar no catálogo"
          hint="Desligado, o serviço some do catálogo mas continua salvo aqui."
          checked={procForm.active !== false}
          onChange={(checked) => setProcForm({ ...procForm, active: checked })}
        />
        <SwitchRow
          label="Cliente pode agendar online"
          hint="Desligado, o botão de agendar leva para o seu WhatsApp."
          checked={procForm.bookable !== false}
          onChange={(checked) => setProcForm({ ...procForm, bookable: checked })}
        />
      </div>

      <div className="lm-form-group">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
          <label style={{ marginBottom: 0 }}>CATEGORIA *</label>
          <button
            type="button"
            className="lm-btn-add-cat-inline"
            onClick={() => {
              if (onOpenAddCatModal) {
                onOpenAddCatModal();
              }
            }}
          >
            + Nova Categoria
          </button>
        </div>
        <select
          className="lm-form-select"
          value={procForm.category || safeCategories[0] || 'Geral'}
          onChange={(e) => setProcForm({ ...procForm, category: e.target.value })}
        >
          {safeCategories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
        <div className="lm-form-group">
          <label>MANUTENÇÃO (OPCIONAL)</label>
          <input
            type="text"
            value={procForm.maintenance || ''}
            onChange={(e) => setProcForm({ ...procForm, maintenance: e.target.value })}
            placeholder="Ex: 60,00 (até 20 dias)"
          />
        </div>
        <div className="lm-form-group">
          <label>EFEITO VISUAL (OPCIONAL)</label>
          <input
            type="text"
            value={procForm.visualEffect || ''}
            onChange={(e) => setProcForm({ ...procForm, visualEffect: e.target.value })}
            placeholder="Natural, Discreto & Elegante"
          />
        </div>
      </div>

      <div className="lm-form-group">
        <label>FOTO DO SERVIÇO</label>
        {isKnownInAppBrowser() && (
          <p className="lm-filepicker-inapp-hint">
            Parece que você abriu esse link por dentro de outro app (Instagram, Facebook ou TikTok). Se o seletor de
            fotos não abrir, toque em "⋮" e escolha "Abrir no navegador".
          </p>
        )}
        <div className="lm-svc-photo-row">
          {procForm.image_url ? (
            <div className="lm-svc-photo-preview-wrap">
              <img src={procForm.image_url} alt="Preview" />
              {uploadingProcSlot === 'main' && <span className="lm-svc-photo-spinner" aria-label="Enviando foto..." />}
            </div>
          ) : (
            <label className="lm-svc-photo-preview-wrap lm-svc-photo-preview-wrap--empty" onClick={handleLabelClick}>
              {uploadingProcSlot === 'main' ? (
                <span className="lm-svc-photo-spinner" aria-label="Enviando foto..." />
              ) : (
                <span className="lm-svc-photo-add-badge">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round">
                    <line x1="12" y1="5" x2="12" y2="19" />
                    <line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                </span>
              )}
              <input type="file" accept="image/*" onChange={handleFileChange} style={{ display: 'none' }} />
            </label>
          )}
          <div className="lm-svc-photo-actions">
            <label className="lm-svc-photo-upload-btn" onClick={handleLabelClick}>
              <span>📤 ESCOLHER FOTO</span>
              <input type="file" accept="image/*" onChange={handleFileChange} style={{ display: 'none' }} />
            </label>
            {procForm.image_url && (
              <button type="button" className="lm-svc-photo-remove-link" onClick={() => setProcForm((prev) => ({ ...prev, image_url: '' }))}>
                Remover foto
              </button>
            )}
          </div>
        </div>
        {showStuckHint && (
          <p className="lm-filepicker-stuck-hint">
            Não abriu? Copie este link e cole direto no Chrome ou Safari.{' '}
            <button type="button" onClick={copyPageLink}>
              {copied ? '✓ Copiado!' : 'Copiar link'}
            </button>
          </p>
        )}

        {/* Fotos extras (pedido real, 2026-10-22) — cada clique em "+
         *  Adicionar mais fotos" revela mais 1 linha abaixo, no mesmo
         *  formato da linha principal acima (quadrado + botão "ESCOLHER
         *  FOTO" do lado) — não todas de uma vez. O link some ao atingir
         *  `MAX_EXTRA_PHOTOS`, indicando que não dá pra adicionar mais. */}
        {Array.from({ length: extraRowCount }).map((_, i) => {
          const url = procForm.extra_photos?.[i];
          const picker = extraSlotPickers[i];
          return (
            <div className="lm-svc-photo-row lm-svc-photo-row--extra" key={i}>
              {url ? (
                <div className="lm-svc-photo-preview-wrap">
                  <img src={url} alt={`Foto extra ${i + 1}`} />
                  {uploadingProcSlot === i && <span className="lm-svc-photo-spinner" aria-label="Enviando foto..." />}
                </div>
              ) : (
                <label className="lm-svc-photo-preview-wrap lm-svc-photo-preview-wrap--empty" onClick={picker.handleLabelClick}>
                  {uploadingProcSlot === i ? (
                    <span className="lm-svc-photo-spinner" aria-label="Enviando foto..." />
                  ) : (
                    <span className="lm-svc-photo-add-badge">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round">
                        <line x1="12" y1="5" x2="12" y2="19" />
                        <line x1="5" y1="12" x2="19" y2="12" />
                      </svg>
                    </span>
                  )}
                  <input type="file" accept="image/*" onChange={picker.handleChange} style={{ display: 'none' }} />
                </label>
              )}
              <div className="lm-svc-photo-actions">
                <label className="lm-svc-photo-upload-btn" onClick={picker.handleLabelClick}>
                  <span>📤 ESCOLHER FOTO</span>
                  <input type="file" accept="image/*" onChange={picker.handleChange} style={{ display: 'none' }} />
                </label>
                {url && (
                  <button type="button" className="lm-svc-photo-remove-link" onClick={() => removeExtraPhoto(i)}>
                    Remover foto
                  </button>
                )}
              </div>
              {i === extraRowCount - 1 && (
                <button
                  type="button"
                  className="lm-svc-photo-extra-retract"
                  aria-label="Remover esta foto extra"
                  onClick={() => retractLastExtraRow(i)}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round">
                    <line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                </button>
              )}
            </div>
          );
        })}

        {extraRowCount < MAX_EXTRA_PHOTOS && (
          <button
            type="button"
            className="lm-svc-photo-extra-add-link"
            onClick={() => setExtraRowCount((c) => Math.min(MAX_EXTRA_PHOTOS, c + 1))}
          >
            + Adicionar mais fotos
          </button>
        )}
      </div>

      <div className="lm-form-group">
        <label>DESCRIÇÃO</label>
        <textarea
          rows={3}
          value={procForm.description || ''}
          onChange={(e) => setProcForm({ ...procForm, description: e.target.value })}
          placeholder="Um fio sintético ultrafino acoplado a cada cílio natural saudável. O resultado mais elegante e discreto: olhar iluminado com efeito de rímel perfeito."
        />
      </div>

      {procFormError && (
        <div style={{ color: '#dc2626', fontSize: '0.82rem', fontWeight: 600, marginBottom: '12px', textAlign: 'center' }}>
          ⚠️ {procFormError}
        </div>
      )}
      </div>
      </div>

      <div className="lm-modal-actions">
        <button type="button" className="lm-modal-btn lm-modal-btn-cancel" onClick={onClose}>
          Cancelar
        </button>
        <button
          type="button"
          className="lm-modal-btn lm-modal-btn-confirm"
          onClick={() => {
            if (!procForm.title.trim()) {
              setProcFormError('Por favor informe o nome do procedimento.');
              return;
            }
            if (!procForm.duration_minutes || procForm.duration_minutes < 5) {
              setProcFormError('Por favor escolha a duração do procedimento.');
              return;
            }
            if (variations.some((v) => !v.name.trim())) {
              setProcFormError('Dê um nome para cada opção (ou remova a que estiver vazia).');
              return;
            }
            if (variations.some((v) => !v.duration_minutes || v.duration_minutes < 5)) {
              setProcFormError('Escolha a duração de cada opção.');
              return;
            }
            setProcFormError('');
            onSaveProcedure(procForm, editingProcIndex);
            onClose();
          }}
        >
          💾 Salvar Alterações
        </button>
      </div>
    </div>
  );
};
