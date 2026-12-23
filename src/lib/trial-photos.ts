/** Quais fotos sair junto com um teste apagado (2026-12-23). Arquivo puro (sem
 *  imports): testado em `scripts/test-trial-rules.mjs`. */

/** Caminhos do bucket `catalog-assets` citados em qualquer campo de `rows`. */
export function photoPathsIn(rows: unknown): string[] {
  const text = JSON.stringify(rows ?? null);
  const paths = [...text.matchAll(/\/catalog-assets\/([^"?#\\\s]+)/g)].map((m) => {
    try {
      return decodeURIComponent(m[1]);
    } catch {
      return m[1];
    }
  });
  return [...new Set(paths)];
}

/** As que ela usa, menos as que outro estúdio também usa. As soltas da pasta
 *  (trocadas por outra foto) só saem se nenhum outro estúdio usa essa pasta. */
export function planPhotoCleanup(p: { slug: string; own: string[]; folder: string[]; others: Set<string> }): string[] {
  const shared = [...p.others].some((path) => path.startsWith(`${p.slug}/`));
  return [...new Set([...p.own, ...(shared ? [] : p.folder)])].filter((path) => !p.others.has(path));
}
