/** Edição de um serviço na prévia grátis (2026-12-22): o que ela pode mudar
 *  antes de assinar — nome, preço, duração e mostrar/esconder, mais o preço e
 *  a duração das opções que já existem. Arquivo puro (sem `server-only`),
 *  testado em `scripts/test-preview-edit.mjs`. */

export interface PreviewVariationEdit {
  id: string;
  duration_minutes: number;
  price: number | null;
}

export interface PreviewServiceEdit {
  id: string;
  title: string;
  price: number | null;
  price_from: boolean;
  duration_minutes: number;
  active: boolean;
  variations: PreviewVariationEdit[];
}

export type PreviewEditResult = { ok: true; edit: PreviewServiceEdit } | { ok: false; message: string };

export const PREVIEW_TITLE_MAX = 80;
const MAX_PRICE = 99999;
const MAX_VARIATIONS = 20;

function cleanPrice(value: unknown): { ok: boolean; price: number | null } {
  if (value === null || value === undefined) return { ok: true, price: null };
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > MAX_PRICE) return { ok: false, price: null };
  return { ok: true, price: Math.round(value * 100) / 100 };
}

function cleanDuration(value: unknown): number | null {
  return typeof value === 'number' && Number.isInteger(value) && value >= 5 && value <= 720 ? value : null;
}

/** Confere o que veio do navegador. Link no nome é recusado (mesma regra do
 *  nome da prévia): a página é pública e qualquer visitante pode criar uma. */
export function cleanPreviewEdit(body: unknown): PreviewEditResult {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  if (typeof b.id !== 'string' || !b.id) return { ok: false, message: 'Serviço não encontrado.' };

  const title = typeof b.title === 'string' ? b.title.trim().replace(/\s+/g, ' ') : '';
  if (title.length < 2) return { ok: false, message: 'Escreva o nome do serviço.' };
  if (title.length > PREVIEW_TITLE_MAX) return { ok: false, message: 'O nome do serviço ficou muito longo.' };
  if (/https?:|www\.|@/i.test(title)) return { ok: false, message: 'O nome do serviço não pode ter link.' };

  const price = cleanPrice(b.price);
  if (!price.ok) return { ok: false, message: 'Confira o preço do serviço.' };
  const duration = cleanDuration(b.duration_minutes);
  if (duration === null) return { ok: false, message: 'Escolha a duração do serviço.' };

  const variations: PreviewVariationEdit[] = [];
  for (const raw of Array.isArray(b.variations) ? b.variations.slice(0, MAX_VARIATIONS) : []) {
    const v = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
    const vPrice = cleanPrice(v.price);
    const vDuration = cleanDuration(v.duration_minutes);
    if (typeof v.id !== 'string' || !vPrice.ok || vDuration === null) {
      return { ok: false, message: 'Confira o preço e a duração das opções.' };
    }
    variations.push({ id: v.id, price: vPrice.price, duration_minutes: vDuration });
  }

  return {
    ok: true,
    edit: {
      id: b.id,
      title,
      price: price.price,
      price_from: price.price !== null && b.price_from === true,
      duration_minutes: duration,
      active: b.active !== false,
      variations,
    },
  };
}
