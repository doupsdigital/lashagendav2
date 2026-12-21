'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ProcedureGrid } from '@/components/catalog/ProcedureGrid';
import { ProcedureModal } from '@/components/catalog/modals/ProcedureModal';
import { VisualEditorBottomBar } from '@/components/catalog/VisualEditorBottomBar';
import type { CatalogOrderData, ProcedureItem } from '@/types/catalog';
import '@/styles/visual-editor.css';
import type { SceneProps } from '../TutorialPlayer';
import { scrollToChild } from './scroll';

/** Tutorial "Adicionar um serviço" (2026-12-21) — com os componentes REAIS do
 *  editor do catálogo, na mesma ordem do editor de verdade:
 *
 *    desce até "➕ Adicionar Novo Procedimento" → abre "Criar Novo
 *    Procedimento" → nome → preço → duração → rola até a foto → "ESCOLHER
 *    FOTO" (enviando… → foto) → "Salvar Alterações" (já salva: "✨
 *    Procedimento adicionado!") → 👁️ ver o catálogo → desce até o serviço
 *    novo (o último), em destaque, como a cliente vê.
 *
 *  A cena rola dentro de `.tut-scroll`, e não no `.tut-app`: assim a barra de
 *  baixo, o aviso e a janela (`position: fixed`, presos ao `.tut-app`) não
 *  rolam junto. Seletor que deixar de existir avisa no console (regra do
 *  PLAYBOOK_IA.md, seção 4). */

const CATEGORY = 'Extensão de Cílios';
const photo = (name: string) => `/landing/mural/${name}.webp`;

const START: ProcedureItem[] = [
  { id: 'a1', title: 'Volume Brasileiro', price: 150, duration_minutes: 90, category: CATEGORY, image_url: photo('volume-brasileiro') },
  { id: 'a2', title: 'Clássico Fio a Fio', price: 120, duration_minutes: 90, category: CATEGORY, image_url: photo('classico-fio-a-fio') },
  { id: 'a3', title: 'Lash Lifting', price: 120, duration_minutes: 60, category: 'Lash Lifting', image_url: photo('lash-lifting') },
];
const NEW_NAME = 'Mega Volume';
const NEW_PRICE = 200;
const NEW_MINUTES = 120;
const NEW_PHOTO = photo('mega-volume');

const CATALOG = { slug: 'exemplo', client_name: 'Studio Bella', layout_model: 'mosaico', theme_variant: 'rose' } as CatalogOrderData;

type ProcForm = ProcedureItem & { maintenance?: string; visualEffect?: string };

/** O formulário vazio, igual ao do editor real para um serviço novo
 *  (`VisualEditorModals.tsx`). */
const EMPTY: ProcForm = {
  id: '',
  title: '',
  price: null,
  duration_minutes: 0,
  price_from: false,
  bookable: true,
  active: true,
  variations: [],
  category: CATEGORY,
  description: '',
  image_url: '',
  badge: '',
  is_highlight: false,
  maintenance: '',
  visualEffect: '',
};

const SEL = {
  add: '.lm-btn-add-service',
  name: '.lm-modal-scroll input[type="text"]',
  price: '.lm-modal-scroll input[inputmode="decimal"]',
  hours: '.lm-duration-select select',
  photo: '.lm-svc-photo-upload-btn',
  modalScroll: '.lm-modal-scroll',
  save: '.lm-modal-btn-confirm',
  view: '#lm-btn-view-catalog',
  lastTile: '.mosaico__grid > :last-child',
};

const noop = () => {};

export function AddServiceScene({ runId, root, tap, caption, onEnd }: SceneProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [procedures, setProcedures] = useState<ProcedureItem[]>(START);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState<ProcForm>(EMPTY);
  const [uploading, setUploading] = useState<'main' | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [client, setClient] = useState(false);
  const [highlight, setHighlight] = useState(false);

  useEffect(() => {
    setProcedures(START);
    setModal(false);
    setForm(EMPTY);
    setUploading(null);
    setToast(null);
    setClient(false);
    setHighlight(false);
    if (scrollRef.current) scrollRef.current.scrollTop = 0;

    const timers: ReturnType<typeof setTimeout>[] = [];
    // Mesmo ritmo aprovado no "Editar um serviço" (PACE 1,4).
    const PACE = 1.4;
    const at = (ms: number, run: () => void) => timers.push(setTimeout(run, ms * PACE));
    const scene = () => scrollRef.current;
    const modalScroll = () => root()?.querySelector<HTMLElement>(SEL.modalScroll) ?? null;

    at(0, () => caption('Este é o seu catálogo, no modo edição.'));

    // 1. Descer até o botão de adicionar e tocar nele.
    at(1200, () => caption('Desça até o fim e toque em “Adicionar Novo Procedimento”.', 1));
    at(2000, () => scrollToChild(scene(), SEL.add, 260));
    at(3600, () => tap(SEL.add));
    at(4100, () => {
      setForm(EMPTY);
      setModal(true);
    });

    // 2. Nome, letra por letra.
    at(5100, () => caption('Escreva o nome do serviço.', 2));
    at(5800, () => tap(SEL.name));
    for (let i = 1; i <= NEW_NAME.length; i += 1) {
      at(6100 + i * 110, () => setForm((f) => ({ ...f, title: NEW_NAME.slice(0, i) })));
    }

    // 3. Preço.
    at(8100, () => caption('Coloque o preço.', 3));
    at(8800, () => tap(SEL.price));
    at(9200, () => setForm((f) => ({ ...f, price: 2 })));
    at(9500, () => setForm((f) => ({ ...f, price: 20 })));
    at(9800, () => setForm((f) => ({ ...f, price: NEW_PRICE })));

    // 4. Duração (horas).
    at(10600, () => caption('Escolha quanto tempo o atendimento leva.', 4));
    at(11400, () => tap(SEL.hours));
    at(11900, () => setForm((f) => ({ ...f, duration_minutes: NEW_MINUTES })));

    // 5. Foto: rola a janela até ela, "ESCOLHER FOTO", envia, aparece.
    at(12800, () => caption('Desça até a foto e toque em “Escolher foto”.', 5));
    at(13500, () => scrollToChild(modalScroll(), SEL.photo, 120));
    at(15100, () => tap(SEL.photo));
    at(15500, () => setUploading('main'));
    at(16900, () => {
      setUploading(null);
      setForm((f) => ({ ...f, image_url: NEW_PHOTO }));
    });

    // 6. Salvar: no editor real, "Salvar Alterações" já salva o catálogo.
    at(17800, () => caption('Toque em “Salvar Alterações”. Pronto, já está salvo!', 6));
    at(18700, () => tap(SEL.save));
    at(19100, () => {
      setModal(false);
      setProcedures((list) => [
        ...list,
        { id: 'a-novo', title: NEW_NAME, price: NEW_PRICE, duration_minutes: NEW_MINUTES, category: CATEGORY, image_url: NEW_PHOTO },
      ]);
      setToast('✨ Procedimento adicionado!');
    });
    at(21500, () => setToast(null));

    // 7. Ver como a cliente vê e descer até o serviço novo (o último).
    at(21800, () => caption('Toque no 👁️ para ver como a cliente vê.', 7));
    at(22700, () => tap(SEL.view));
    at(23200, () => {
      if (scene()) scene()!.scrollTop = 0;
      setClient(true);
    });
    at(24300, () => scrollToChild(scene(), SEL.lastTile, 200));
    at(25600, () => {
      setHighlight(true);
      caption('Prontinho! O serviço novo já aparece no catálogo.', 'fim');
    });
    at(30000, onEnd);

    return () => timers.forEach(clearTimeout);
    // `tap`, `root`, `caption` e `onEnd` são estáveis (useCallback no player).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runId]);

  return (
    <div ref={scrollRef} className={`tut-scroll${highlight ? ' tut-hl-last' : ''}`}>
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
            editingProcIndex={null}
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
