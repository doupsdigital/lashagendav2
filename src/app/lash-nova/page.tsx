import type { Metadata } from 'next';
import { LashNovaEntry } from '@/components/self-serve-v2/LashNovaEntry';

export const metadata: Metadata = {
  title: 'LashAgenda — Catálogo e agendamento para Lash Designers',
  description: 'Digite seu nome e veja seu Catálogo Digital de Lash Designer pronto em segundos. Grátis, sem cadastro.',
  robots: { index: false, follow: false },
};

/** Rota de teste da landing com animações (2026-12-15). Cópia de `/lash`,
 *  fora do índice dos buscadores e sem rastreamento. */
export default function LashNovaPage() {
  return <LashNovaEntry />;
}
