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
  // Só para anúncio (teste A/B): fora dos buscadores, para não competir com `/lash`.
  robots: { index: false, follow: false },
};

/** Landing de Lash, versão curta (2026-12-15): topo, gerador e planos. Para
 *  o teste A/B dos anúncios contra a longa (`/` e `/lash`). */
export default function LashShortPage() {
  return <LashLandingEntry version="curta" />;
}
