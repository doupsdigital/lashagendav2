'use client';

import { useEffect } from 'react';
import { rememberAdOrigin } from './ad-origin-storage';

/** Só nas páginas de venda: lembra de qual anúncio a pessoa veio. */
export function FbclidTracker() {
  useEffect(() => rememberAdOrigin(), []);
  return null;
}
