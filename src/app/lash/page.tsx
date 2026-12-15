import type { Metadata } from 'next';
import { LashLandingEntry } from '@/components/self-serve-v2/LashLandingEntry';

export const metadata: Metadata = {
  title: 'LashAgenda — Catálogo e agendamento para Lash Designers',
  description: 'Digite seu nome e veja seu catálogo com agendamento pronto em segundos. Grátis, sem cadastro.',
  openGraph: {
    title: 'Veja o seu catálogo com agendamento pronto em segundos',
    description: 'Digite seu nome e veja como fica. Grátis, sem cadastro.',
    type: 'website',
  },
};

/** Landing de Lash, versão longa (2026-12-15; antes, a página de
 *  autosserviço de 2026-11-17, guardada em `components/self-serve/`). A
 *  mesma versão também é servida em `/` (link dos anúncios). A curta, só
 *  para anúncio, fica em `/lashc`. */
export default function LashSelfServePage() {
  return <LashLandingEntry version="longa" />;
}
