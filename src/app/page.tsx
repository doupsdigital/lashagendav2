import { LashLandingEntry } from '@/components/self-serve-v2/LashLandingEntry';
import { InstalledHomeRedirect } from '@/components/app-shell/InstalledHomeRedirect';

/** Home: landing de Lash, versão longa (2026-12-15) — a mesma de `/lash`,
 *  porque os anúncios apontam para cá (`/?nicho=lash`). */
export default function HomePage() {
  return (
    <>
      <InstalledHomeRedirect />
      <LashLandingEntry version="longa" />
    </>
  );
}
