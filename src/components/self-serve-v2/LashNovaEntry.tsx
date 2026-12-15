import { SelfServeLandingPage } from './SelfServeLandingPage';
import { LANDING_NICHE_CONTENT } from './landing-content';

/** Cópia de teste da landing (`/lash-nova`, 2026-12-15). Diferente da
 *  original (`self-serve/LashSelfServeEntry`), sem FbclidTracker nem
 *  PostHogTracker: a rota de teste não rastreia nada. */
export function LashNovaEntry() {
  return <SelfServeLandingPage content={LANDING_NICHE_CONTENT.lash} />;
}
