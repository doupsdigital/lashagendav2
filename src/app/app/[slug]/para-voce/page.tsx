import React from 'react';
import { notFound, redirect } from 'next/navigation';
import { Sparkles } from 'lucide-react';
import { getStudioForProfessionalApp } from '@/lib/studio-service';
import { isProfessionalRequestAuthorized } from '@/lib/professional-session';
import { PageTitleBar } from '@/components/app-shell/PageTitleBar';
import { ForYouList } from '@/components/for-you/ForYouList';
import { FOR_YOU_AVAILABLE } from '@/lib/for-you-products';

interface ParaVocePageProps {
  params: Promise<{ slug: string }>;
}

/** Vitrine "Para você" (parte 2, seção 6): outros produtos da dona, no
 *  menu lateral e na barra de baixo. Cada um abre por dentro antes de sair do app. */
export default async function ParaVocePage({ params }: ParaVocePageProps) {
  const { slug } = await params;
  if (!(await isProfessionalRequestAuthorized(slug))) return null;
  const order = await getStudioForProfessionalApp(slug);
  if (!order) notFound();
  if (FOR_YOU_AVAILABLE.length === 0) redirect(`/app/${slug}/inicio`);

  return (
    <>
      <PageTitleBar title="Para você" icon={<Sparkles className="w-5 h-5 text-ink-soft" />} slug={slug} />
      <main className="max-w-md mx-auto px-5 pt-6 pb-6 flex flex-col gap-4">
        <div>
          <h1 className="font-serif-pro font-bold text-2xl text-ink leading-tight">Para você crescer como lash</h1>
          <p className="text-[15px] text-ink-soft mt-1">Aprenda, encha a agenda e divulgue seu trabalho.</p>
        </div>

        <ForYouList />
      </main>
    </>
  );
}
