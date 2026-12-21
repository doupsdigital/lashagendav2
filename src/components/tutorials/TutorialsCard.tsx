import Link from 'next/link';
import { PlayCircle, ChevronRight } from 'lucide-react';
import { TUTORIALS } from '@/lib/tutorials';

/** Cartão do Início (2026-12-21): leva aos tutoriais animados. Com um só
 *  tutorial, abre ele direto; com mais, abre a lista. */
export function TutorialsCard({ slug }: { slug: string }) {
  const only = TUTORIALS.length === 1 ? TUTORIALS[0] : null;
  const href = only ? `/app/${slug}/tutoriais?t=${only.key}` : `/app/${slug}/tutoriais`;
  return (
    <Link
      href={href}
      className="flex items-center gap-4 rounded-2xl p-5 bg-surface border border-linen transition-transform active:scale-[0.98]"
    >
      <div className="w-12 h-12 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
        <PlayCircle className="w-6 h-6" />
      </div>
      <div className="flex-1 min-w-0">
        <h2 className="font-serif-pro font-bold text-lg leading-tight text-ink">Aprenda em segundos</h2>
        <p className="text-sm text-ink-soft mt-0.5">
          {only ? `Tutorial: ${only.title.toLowerCase()}` : 'Tutoriais rápidos de como usar o app'}
        </p>
      </div>
      <ChevronRight className="w-5 h-5 text-ink-soft shrink-0" />
    </Link>
  );
}
