'use client';

import { useEffect } from 'react';
import { applyAppTheme, type AppTheme } from '@/lib/app-theme';

/** Mantém o <html> com o tema salvo do estúdio enquanto o app está aberto
 *  (inclusive depois de trocar em Configurações) e tira ao sair do app,
 *  para o tema não vazar para outras páginas. */
export function AppThemeSync({ theme }: { theme: AppTheme }) {
  useEffect(() => {
    applyAppTheme(theme);
  }, [theme]);
  useEffect(() => () => document.documentElement.removeAttribute('data-app-theme'), []);
  return null;
}
