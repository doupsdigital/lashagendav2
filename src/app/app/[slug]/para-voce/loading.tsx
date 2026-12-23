import { Sparkles } from 'lucide-react';
import { PageTitleBarSkeleton } from '@/components/app-shell/PageTitleBarSkeleton';
import { LoadingSpinner } from '@/components/app-shell/LoadingSpinner';

/** Tela de carregamento da aba Para você (mesmo padrão de Clientes). */
export default function ParaVoceLoading() {
  return (
    <>
      <PageTitleBarSkeleton title="Para você" icon={<Sparkles className="w-5 h-5 text-ink-soft" />} />
      <LoadingSpinner />
    </>
  );
}
