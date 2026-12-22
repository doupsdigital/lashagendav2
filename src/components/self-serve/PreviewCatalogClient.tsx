'use client';

import { useState, type ComponentProps } from 'react';
import { capture } from '@/lib/analytics';
import type { PreviewServiceEdit } from '@/lib/preview-edit';
import { PreviewServiceModal } from './PreviewServiceModal';
import { CatalogLayout } from '@/components/catalog/CatalogLayout';
import type { LayoutModel, ProcedureItem, ThemeVariant } from '@/types/catalog';

type CatalogLayoutProps = ComponentProps<typeof CatalogLayout>;

/** Prévia grátis do funil Lash com os botões de Tema (Rosé/Luxury) e Modelo
 *  (Mosaico/Clássico) do showroom (2026-11-18). A troca é na hora, na tela, e
 *  também é guardada na prévia (`/api/preview/style`, só pra quem gerou e só
 *  enquanto é prévia) — o menu já nasce ativado do jeito que ela escolheu.
 *  Se não der pra guardar (ex: outra pessoa abrindo o link), só não salva. */
function saveStyle(change: { theme?: ThemeVariant; layout?: LayoutModel }) {
  fetch('/api/preview/style', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(change),
    keepalive: true,
  }).catch(() => {});
}

/** Avisa a página de vendas (que mede o funil) quando o catálogo está
 *  embutido nela; aberto sozinho, registra direto. */
function notifyEdit(action: 'open' | 'saved') {
  if (window.parent !== window) window.parent.postMessage({ type: 'PREVIEW_EDIT', action }, window.location.origin);
  else capture(`preview_edit_${action}`, { funnel: 'lash_self_serve' });
}

type PreviewCatalogClientProps = Pick<CatalogLayoutProps, 'data' | 'previewMode'> & {
  /** Só para quem criou a prévia (conferido no servidor). */
  canEdit?: boolean;
};

export function PreviewCatalogClient({ data, previewMode, canEdit = false }: PreviewCatalogClientProps) {
  const [procedures, setProcedures] = useState<ProcedureItem[]>(data.procedures);
  const [editing, setEditing] = useState<ProcedureItem | null>(null);
  const [showInvite, setShowInvite] = useState(canEdit);
  const [toast, setToast] = useState(false);

  const openEditor = (item: ProcedureItem) => {
    setEditing(item);
    notifyEdit('open');
  };

  const handleSaved = ({ variations, ...fields }: PreviewServiceEdit) => {
    setProcedures((prev) =>
      prev.map((p) =>
        p.id === fields.id
          ? { ...p, ...fields, variations: p.variations?.map((v) => ({ ...v, ...variations.find((e) => e.id === v.id) })) }
          : p
      )
    );
    setEditing(null);
    setShowInvite(false);
    setToast(true);
    window.setTimeout(() => setToast(false), 1800);
    notifyEdit('saved');
  };

  const [themeVariant, setThemeVariant] = useState<ThemeVariant>((data.theme_variant as ThemeVariant) || 'rose');
  const [layoutModel, setLayoutModel] = useState<LayoutModel>((data.layout_model as LayoutModel) || 'mosaico');

  return (
    <>
      {themeVariant === 'luxury' && <style>{`html, body { background: #0a0807; color: #f3efe9; }`}</style>}
      <CatalogLayout
        data={{ ...data, procedures, theme_variant: themeVariant, layout_model: layoutModel }}
        previewMode={previewMode}
        onPreviewEdit={canEdit ? openEditor : undefined}
        themeSwitcher={{
          value: themeVariant,
          onChange: (theme) => {
            setThemeVariant(theme);
            saveStyle({ theme });
          },
        }}
        layoutSwitcher={{
          value: layoutModel,
          onChange: (layout) => {
            setLayoutModel(layout);
            saveStyle({ layout });
          },
        }}
      />
      {showInvite && !editing && procedures.length > 0 && (
        <div className={`lm-preview-invite${themeVariant === 'luxury' ? ' lm-preview-invite--luxury' : ''}`}>
          {/* Abre direto o 1º serviço: rolar até a lista de dentro do iframe
              faria a página de vendas rolar junto. */}
          <button type="button" className="lm-preview-invite__main" onClick={() => openEditor(procedures[0])}>
            ✏️ Deixe com a sua cara: <strong>coloque o seu preço</strong>
          </button>
          <button type="button" className="lm-preview-invite__close" aria-label="Fechar aviso" onClick={() => setShowInvite(false)}>
            ✕
          </button>
        </div>
      )}
      {editing && <PreviewServiceModal service={editing} theme={themeVariant} onClose={() => setEditing(null)} onSaved={handleSaved} />}
      {toast && (
        <div className="lm-inline-toast-overlay" role="status">
          <div className="lm-inline-toast">✅ Salvo no seu catálogo!</div>
        </div>
      )}
    </>
  );
}
