import { adOriginFromSearch, cleanAdOrigin, pickAdOrigin, type AdOrigin } from '@/lib/ad-origin';

const STORAGE_KEY = 'lashagenda_origem_v1';
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

function storedOrigin(): AdOrigin {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null') as { at?: number; origin?: unknown } | null;
    if (!saved?.at || Date.now() - saved.at > MAX_AGE_MS) return {};
    return cleanAdOrigin(saved.origin);
  } catch {
    return {};
  }
}

/** Anúncio que trouxe esta visita, ou o último que trouxe ela neste aparelho
 *  (30 dias): quem volta à página sem os códigos no endereço não os perde. */
export function currentAdOrigin(): AdOrigin {
  if (typeof window === 'undefined') return {};
  return pickAdOrigin(adOriginFromSearch(window.location.search), storedOrigin());
}

export function rememberAdOrigin(): void {
  const fromUrl = adOriginFromSearch(window.location.search);
  if (!Object.keys(fromUrl).length) return;
  const origin = pickAdOrigin(fromUrl, storedOrigin());
  // Clique solto que não substituiu o anúncio guardado: não renova o prazo.
  if (origin !== fromUrl) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ at: Date.now(), origin }));
  } catch {
    // sem armazenamento: vale só o que está no endereço
  }
}
