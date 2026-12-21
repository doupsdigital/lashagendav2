// Abre no navegador o app do "estúdio cheio" (deixado pela bateria end-to-end),
// já logado, no servidor de desenvolvimento local. O link de login NÃO é
// impresso na tela — vai direto para o navegador.
//   node scripts/e2e/abrir-estudio-cheio.mjs          (usa http://localhost:3001)
//   E2E_OPEN_BASE=http://localhost:3000 node scripts/e2e/abrir-estudio-cheio.mjs
import { spawn } from 'node:child_process';
import { safetyCheck, db, manifest } from './lib.mjs';

safetyCheck();
const base = process.env.E2E_OPEN_BASE || 'http://localhost:3001';
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(base)) throw new Error('Só abre em servidor local.');
const query = manifest.keep ? `id=eq.${manifest.keep}` : 'studio_name=eq.Studio Cheio (teste)';
const [s] = await db.get('studios', `${query}&select=slug,edit_token,studio_name`);
if (!s) throw new Error('Estúdio cheio não encontrado (rode a bateria: npm run test:e2e).');
const url = `${base}/api/professional/login?slug=${s.slug}&token=${encodeURIComponent(s.edit_token)}`;
const opener = process.platform === 'win32' ? ['cmd', ['/c', 'start', '""', url.replace(/&/g, '^&')]] : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]];
spawn(opener[0], opener[1], { stdio: 'ignore', detached: true, windowsVerbatimArguments: process.platform === 'win32' }).unref();
console.log(`Abrindo "${s.studio_name}" (/${s.slug}) no navegador, já logado. Catálogo público: ${base}/c/${s.slug}`);
