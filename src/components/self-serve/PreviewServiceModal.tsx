'use client';

import React, { useState } from 'react';
import type { ProcedureItem, ThemeVariant } from '@/types/catalog';
import { PREVIEW_TITLE_MAX, cleanPreviewEdit, type PreviewServiceEdit } from '@/lib/preview-edit';
import { DurationSelect, SwitchRow, inputToPrice, priceToInput } from '@/components/catalog/modals/ProcedureModal';

interface PreviewServiceModalProps {
  service: ProcedureItem;
  /** Tema do catálogo na tela: a janela segue as mesmas cores. */
  theme: ThemeVariant;
  onClose: () => void;
  onSaved: (edit: PreviewServiceEdit) => void;
}

/** Editor de serviço da prévia grátis (2026-12-22): versão curta do
 *  `ProcedureModal` das assinantes, com os mesmos campos visuais. Só o que
 *  deixa o catálogo com a cara dela em segundos: nome, preço, duração e
 *  mostrar/esconder. Fotos ficam para a segunda parte. */
export function PreviewServiceModal({ service, theme, onClose, onSaved }: PreviewServiceModalProps) {
  const [form, setForm] = useState(service);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const variations = form.variations || [];

  const save = async () => {
    const parsed = cleanPreviewEdit(form);
    if (!parsed.ok) {
      setError(parsed.message);
      return;
    }
    setError('');
    setSaving(true);
    try {
      const res = await fetch('/api/preview/service', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.edit),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setError(json?.message || 'Não conseguimos salvar agora. Tente de novo em instantes.');
        setSaving(false);
        return;
      }
      onSaved(json.service as PreviewServiceEdit);
    } catch {
      setError('Sem conexão. Confira sua internet e tente de novo.');
      setSaving(false);
    }
  };

  const updateVariation = (id: string, patch: { price?: number | null; duration_minutes?: number }) =>
    setForm((prev) => ({ ...prev, variations: (prev.variations || []).map((v) => (v.id === id ? { ...v, ...patch } : v)) }));

  return (
    <div className={`lm-modal-overlay${theme === 'luxury' ? ' lm-preview-luxury' : ''}`} role="dialog" aria-modal="true" aria-label={`Editar ${service.title}`}>
      <div className="lm-modal-card lm-modal-card--procedure">
        <h3 className="lm-modal-title lm-modal-title--banner">✏️ Editar serviço</h3>
        <div className="lm-modal-scroll-wrap">
          <div className="lm-modal-scroll">
            <div className="lm-form-group">
              <label htmlFor="pv-title">NOME DO SERVIÇO</label>
              <input
                id="pv-title"
                type="text"
                maxLength={PREVIEW_TITLE_MAX}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>

            <div className="lm-form-group">
              <label htmlFor="pv-price">SEU PREÇO (R$)</label>
              <input
                id="pv-price"
                type="text"
                inputMode="decimal"
                value={priceToInput(form.price)}
                placeholder="Vazio = Sob consulta"
                onChange={(e) => setForm({ ...form, price: inputToPrice(e.target.value) })}
              />
              <SwitchRow
                label="Mostrar “A partir de”"
                checked={form.price !== null && Boolean(form.price_from)}
                disabled={form.price === null}
                onChange={(checked) => setForm({ ...form, price_from: checked })}
              />
            </div>

            <div className="lm-form-group">
              <label>DURAÇÃO</label>
              <DurationSelect value={form.duration_minutes} onChange={(minutes) => setForm({ ...form, duration_minutes: minutes })} />
            </div>

            {variations.length > 0 && (
              <div className="lm-form-group">
                <label>PREÇO DE CADA OPÇÃO</label>
                {variations.map((v) => (
                  <div className="lm-variation" key={v.id}>
                    <strong>{v.name}</strong>
                    <div className="lm-variation__bottom">
                      <DurationSelect value={v.duration_minutes} onChange={(minutes) => updateVariation(v.id, { duration_minutes: minutes })} />
                      <input
                        type="text"
                        inputMode="decimal"
                        aria-label={`Preço de ${v.name}`}
                        value={priceToInput(v.price)}
                        placeholder="Sob consulta"
                        onChange={(e) => updateVariation(v.id, { price: inputToPrice(e.target.value) })}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="lm-form-group">
              <SwitchRow
                label="Eu faço este serviço"
                hint="Desligado, ele não aparece para suas clientes."
                checked={form.active !== false}
                onChange={(checked) => setForm({ ...form, active: checked })}
              />
            </div>
          </div>
        </div>

        {error && (
          <p role="alert" className="lm-preview-edit-error">
            {error}
          </p>
        )}
        <div className="lm-modal-actions">
          <button type="button" className="lm-modal-btn lm-modal-btn-cancel" onClick={onClose} disabled={saving}>
            Cancelar
          </button>
          <button type="button" className="lm-modal-btn lm-modal-btn-confirm" onClick={save} disabled={saving}>
            {saving ? 'Salvando…' : 'Salvar'}
          </button>
        </div>
      </div>
    </div>
  );
}
