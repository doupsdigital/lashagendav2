// Roda a bateria end-to-end inteira (ou só algumas suítes: `node scripts/e2e/run-all.mjs 01 04`).
// Pré-requisitos e segurança: ver scripts/e2e/README.md.
import { readdirSync } from 'node:fs';
import { safetyCheck, saveResults, check, HERE } from './lib.mjs';

safetyCheck();
const only = process.argv.slice(2);
const files = readdirSync(HERE)
  .filter((f) => /^\d\d-.*\.mjs$/.test(f))
  .filter((f) => only.length === 0 || only.some((o) => f.startsWith(o)))
  .sort();

const ctx = {};
const t0 = Date.now();
for (const f of files) {
  const mod = await import(`./${f}`);
  try {
    await mod.default(ctx);
  } catch (error) {
    check(`suíte ${f} terminou sem erro inesperado`, false, error instanceof Error ? `${error.message}\n${error.stack?.split('\n').slice(1, 3).join(' ')}` : String(error));
  }
}
const summary = saveResults({ suites: files, seconds: Math.round((Date.now() - t0) / 1000) });
console.log(`\nResumo: ${summary.ok}/${summary.total} ok, ${summary.fail} falha(s), ${summary.notes} observação(ões) — ${Math.round((Date.now() - t0) / 1000)}s`);
console.log('Detalhes: scripts/e2e/out/resultados.json');
process.exit(summary.fail ? 1 : 0);
