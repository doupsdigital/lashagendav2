import React from 'react';
import { notFound } from 'next/navigation';
import { PlayCircle } from 'lucide-react';
import { getStudioForProfessionalApp } from '@/lib/studio-service';
import { isProfessionalRequestAuthorized } from '@/lib/professional-session';
import { PageTitleBar } from '@/components/app-shell/PageTitleBar';
import { TutorialsList } from '@/components/tutorials/TutorialsList';

interface TutoriaisPageProps {
  params: Promise<{ slug: string }>;
}

/** Tutoriais animados (2026-12-21): animações curtas de como usar cada
 *  funcionalidade, pelo menu lateral (e um cartão no Início). */
export default async function TutoriaisPage({ params }: TutoriaisPageProps) {
  const { slug } = await params;
  if (!(await isProfessionalRequestAuthorized(slug))) return null;
  const order = await getStudioForProfessionalApp(slug);
  if (!order) notFound();

  return (
    <>
      <PageTitleBar title="Tutoriais" icon={<PlayCircle className="w-5 h-5 text-ink-soft" />} slug={slug} />
      <main className="max-w-md mx-auto px-5 pt-6 pb-6 flex flex-col gap-4">
        <div>
          <h1 className="font-serif-pro font-bold text-2xl text-ink leading-tight">Aprenda em segundos</h1>
          <p className="text-[15px] text-ink-soft mt-1">Animações curtas mostrando, passo a passo, como fazer no app.</p>
        </div>
        <TutorialsList slug={slug} />
      </main>
    </>
  );
}
