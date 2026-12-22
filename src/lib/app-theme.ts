/** Tema do app da profissional (Configurações → Aparência do app). Arquivo
 *  sem 'use client' de propósito: o layout (servidor) usa `appThemeScript`
 *  e os componentes do navegador usam `applyAppTheme`. */

export type AppTheme = 'rose' | 'luxury';

/** Liga/desliga o tema Luxury do app (`data-app-theme` no <html>, ver
 *  `src/styles/app-luxury.css`). Só no navegador. */
export function applyAppTheme(theme: AppTheme) {
  if (theme === 'luxury') document.documentElement.setAttribute('data-app-theme', 'luxury');
  else document.documentElement.removeAttribute('data-app-theme');
}

/** Script que roda antes da tela aparecer (sem piscar no Rosé). */
export function appThemeScript(theme: AppTheme) {
  return theme === 'luxury'
    ? `document.documentElement.setAttribute('data-app-theme','luxury');`
    : `document.documentElement.removeAttribute('data-app-theme');`;
}
