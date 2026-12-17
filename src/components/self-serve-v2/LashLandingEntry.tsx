import { FbclidTracker } from '@/components/tracking/FbclidTracker';
import { MetaPixelTracker } from '@/components/tracking/MetaPixelTracker';
import { PostHogTracker } from '@/components/tracking/PostHogTracker';
import { SelfServeLandingPage } from './SelfServeLandingPage';
import { LANDING_NICHE_CONTENT } from './landing-content';
import type { LandingVersion } from './funnel';

/** Landing de Lash com rastreamento (2026-12-15). Duas versões para o teste
 *  A/B dos anúncios: `longa` em `/` e `/lash`, `curta` em `/lashc`. O
 *  `PostHogTracker` registra a visita de cada versão (`landing_variant_view`)
 *  e os eventos do funil levam a mesma `variant`. Pixel da Meta (F15.2,
 *  2026-12-17) só aqui, nas páginas de venda — regra de saúde e pixel,
 *  DECISOES_DE_PRODUTO.md; liga quando `NEXT_PUBLIC_META_PIXEL_ID` existe. */
export function LashLandingEntry({ version }: { version: LandingVersion }) {
  return (
    <>
      <MetaPixelTracker />
      <FbclidTracker />
      <PostHogTracker variant={version} />
      <SelfServeLandingPage content={LANDING_NICHE_CONTENT.lash} version={version} />
    </>
  );
}
