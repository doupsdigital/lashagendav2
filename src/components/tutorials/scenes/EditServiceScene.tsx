'use client';

import React, { useEffect, useState } from 'react';
import { ProcedureGrid } from '@/components/catalog/ProcedureGrid';
import { ProcedureModal } from '@/components/catalog/modals/ProcedureModal';
import { VisualEditorBottomBar } from '@/components/catalog/VisualEditorBottomBar';
import type { CatalogOrderData, ProcedureItem } from '@/types/catalog';
import '@/styles/visual-editor.css';
import type { SceneProps } from '../TutorialPlayer';

/** Tutorial "Editar um serviço" (2026-12-21) — com os componentes REAIS do
 *  editor do catálogo (`ProcedureGrid` no modo edição, `ProcedureModal`,
 *  `VisualEditorBottomBar` e o aviso `.lm-inline-toast`), na mesma ordem do
 *  editor de verdade:
 *
 *    "Editar" no 1º serviço → abre a janela → nome novo digitado → preço
 *    novo → rola até a foto → "ESCOLHER FOTO" (enviando… → foto nova) →
 *    "Salvar Alterações" (já salva: "✅ Procedimento salvo!") → 👁️ ver o
 *    catálogo → o serviço novo em destaque, como a cliente vê.
 *
 *  O "dedo" procura o botão real pelo seletor (`tap`), então acompanha se
 *  ele mudar de lugar. Se um seletor deixar de existir, o console avisa
 *  (o roteiro precisa de ajuste — regra do PLAYBOOK_IA.md, seção 4). */

const CATEGORY = 'Extensão de Cílios';
const photo = (name: string) => `/landing/mural/${name}.webp`;

const START: ProcedureItem[] = [
  { id: 't1', title: 'Volume Brasileiro', price: 150, duration_minutes: 90, category: CATEGORY, image_url: photo('volume-brasileiro') },
  { id: 't2', title: 'Clássico Fio a Fio', price: 120, duration_minutes: 90, category: CATEGORY, image_url: photo('classico-fio-a-fio') },
  { id: 't3', title: 'Volume Russo', price: 190, duration_minutes: 120, category: CATEGORY, image_url: photo('volume-russo') },
  { id: 't4', title: 'Lash Lifting', price: 120, duration_minutes: 60, category: 'Lash Lifting', image_url: photo('lash-lifting') },
];
const NEW_NAME = 'Brasileiro Premium';
const NEW_PHOTO = photo('mega-volume');

const CATALOG = { slug: 'exemplo', client_name: 'Studio Bella', layout_model: 'mosaico', theme_variant: 'rose' } as CatalogOrderData;

type ProcForm = ProcedureItem & { maintenance?: string; visualEffect?: string };

const SEL = {
  edit: '[data-tour="cat-edit-proc"] .lm-svc-btn-action',
  name: '.lm-modal-scroll input[type="text"]',
  price: '.lm-modal-scroll input[inputmode="decimal"]',
  photo: '.lm-svc-photo-upload-btn',
  scroll: '.lm-modal-scroll',
  save: '.lm-modal-btn-confirm',
  view: '#lm-btn-view-catalog',
};

const noop = () => {};

export function EditServiceScene({ runId, root, tap, caption, onEnd }: SceneProps) {
  const [procedures, setProcedures] = useState<ProcedureItem[]>(START);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState<ProcForm>(START[0]);
  const [uploading, setUploading] = useState<'main' | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [client, setClient] = useState(false);

  useEffect(() => {
    setProcedures(START);
    setModal(false);
    setForm(START[0]);
    setUploading(null);
    setToast(null);
    setClient(false);

    const timers: ReturnType<typeof setTimeout>[] = [];
    // Ritmo (2026-12-21, pedidos da dona): os tempos abaixo são a base
    // aprovada (~25 s); PACE estica tudo por igual. No celular ainda ficou
    // rápido, então ~35 s no total. Para mudar o ritmo, mexa só no PACE.
    const PACE = 1.4;
    const at = (ms: number, run: () => void) => timers.push(setTimeout(run, ms * PACE));

    // A legenda de cada passo entra antes do toque, para dar tempo de ler.
    at(0, () => caption('Este é o seu catálogo, no modo edição.'));
    at(1200, () => caption('Toque em “Editar” no serviço que quer mudar.', 1));
    at(2000, () => tap(SEL.edit));
    at(2500, () => {
      setForm(START[0]);
      setModal(true);
    });

    // Nome: apaga e digita o novo, letra por letra.
    at(3500, () => caption('Toque no nome e escreva o novo.', 2));
    at(4200, () => tap(SEL.name));
    at(4600, () => setForm((f) => ({ ...f, title: '' })));
    for (let i = 1; i <= NEW_NAME.length; i += 1) {
      at(4800 + i * 110, () => setForm((f) => ({ ...f, title: NEW_NAME.slice(0, i) })));
    }

    // Preço: 150 → 170.
    at(7400, () => caption('Toque no preço e coloque o valor novo.', 3));
    at(8200, () => tap(SEL.price));
    at(8600, () => setForm((f) => ({ ...f, price: null })));
    at(8900, () => setForm((f) => ({ ...f, price: 1 })));
    at(9200, () => setForm((f) => ({ ...f, price: 17 })));
    at(9500, () => setForm((f) => ({ ...f, price: 170 })));

    // Foto: rola a janela até ela, toca em "ESCOLHER FOTO", envia, troca.
    at(10300, () => caption('Desça até a foto e toque em “Escolher foto”.', 4));
    at(11000, () => {
      const scroll = root()?.querySelector<HTMLElement>(SEL.scroll);
      const target = root()?.querySelector<HTMLElement>(SEL.photo);
      if (!scroll || !target) return;
      const scale = scroll.getBoundingClientRect().height / scroll.offsetHeight || 1;
      const delta = (target.getBoundingClientRect().top - scroll.getBoundingClientRect().top) / scale;
      scroll.scrollTo({ top: scroll.scrollTop + delta - 120, behavior: 'smooth' });
    });
    at(12600, () => tap(SEL.photo));
    at(13000, () => setUploading('main'));
    at(14400, () => {
      setUploading(null);
      setForm((f) => ({ ...f, image_url: NEW_PHOTO }));
    });

    // Salvar: no editor real, "Salvar Alterações" já salva o catálogo.
    at(15300, () => caption('Toque em “Salvar Alterações”. Pronto, já está salvo!', 5));
    at(16200, () => tap(SEL.save));
    at(16600, () => {
      setModal(false);
      setProcedures((list) => [{ ...list[0], title: NEW_NAME, price: 170, image_url: NEW_PHOTO }, ...list.slice(1)]);
      setToast('✅ Procedimento salvo!');
    });
    at(19000, () => setToast(null));

    // Ver o catálogo como a cliente vê.
    at(19300, () => caption('Toque no 👁️ para ver como a cliente vê.', 6));
    at(20200, () => tap(SEL.view));
    at(20700, () => setClient(true));
    at(21300, () => caption('Prontinho! A cliente já vê o serviço com nome, preço e foto novos.', 'fim'));
    at(25000, onEnd);

    return () => timers.forEach(clearTimeout);
    // `tap`, `root` e `onEnd` são estáveis (useCallback no player).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runId]);

  return (
    <div className={client ? 'tut-hl' : undefined}>
      <ProcedureGrid
        key={client ? 'cliente' : 'editor'}
        procedures={procedures}
        allCategories={[CATEGORY, 'Lash Lifting']}
        whatsappNumber=""
        clientName={CATALOG.client_name}
        layoutModel="mosaico"
        isEditMode={!client}
        onEditProc={noop}
        onDeleteProc={noop}
        onReorderProcedures={noop}
        onOpenAddProcModal={noop}
        onOpenAddCatModal={noop}
      />

      {!client && (
        <VisualEditorBottomBar
          catalogData={CATALOG}
          isSaved
          canUndo={false}
          canRedo={false}
          onUndo={noop}
          onRedo={noop}
          onToggleTheme={noop}
          onToggleLayout={noop}
          onDiscard={noop}
          onSave={noop}
          isSaving={false}
        />
      )}

      {toast && (
        <div className="lm-inline-toast-overlay">
          <div className="lm-inline-toast">{toast}</div>
        </div>
      )}

      {modal && (
        <div className="lm-modal-overlay is-open">
          <ProcedureModal
            procForm={form}
            setProcForm={setForm}
            editingProcIndex={0}
            safeCategories={[CATEGORY, 'Lash Lifting']}
            procFormError=""
            setProcFormError={noop}
            onFileUpload={noop}
            uploadingProcSlot={uploading}
            onSaveProcedure={noop}
            onClose={noop}
          />
        </div>
      )}
    </div>
  );
}
