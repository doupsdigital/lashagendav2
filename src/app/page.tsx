import { LashSelfServeEntry } from '@/components/self-serve/LashSelfServeEntry';
import { InstalledHomeRedirect } from '@/components/app-shell/InstalledHomeRedirect';

/** Home: página de autosserviço (prévia pelo nome + Cakto). A landing própria
 *  do LashAgenda é refeita na F15. */
export default function HomePage() {
  return (
    <>
      <InstalledHomeRedirect />
      <LashSelfServeEntry />
    </>
  );
}
