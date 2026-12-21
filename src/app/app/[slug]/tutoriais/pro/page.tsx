import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronLeft, PlayCircle } from 'lucide-react';
import { getStudioForProfessionalApp } from '@/lib/studio-service';
import { isProfessionalRequestAuthorized } from '@/lib/professional-session';
import { PageTitleBar } from '@/components/app-shell/PageTitleBar';
import { TutorialsList } from '@/components/tutorials/TutorialsList';

interface TutoriaisProPageProps {
  params: Promise<{ slug: string }>;
}

/** Tutoriais dos recursos do Pro (2026-12-21, pedido da dona): ficam numa
 *  tela própria, aberta pelo cartão "Recursos Pro" da tela Tutoriais. Abre
 *  para todas — quem ainda não tem o Pro também vê como funciona. */
export default async function TutoriaisProPage({ params }: TutoriaisProPageProps) {
  const { slug } = await params;
  if (!(await isProfessionalRequestAuthorized(slug))) return null;
  const order = await getStudioForProfessionalApp(slug);
  if (!order) notFound();

  return (
    <>
      <PageTitleBar title="Tutoriais" icon={<PlayCircle className="w-5 h-5 text-ink-soft" />} slug={slug} />
      <main className="max-w-md mx-auto px-5 pt-4 pb-6 flex flex-col gap-4">
        <Link href={`/app/${slug}/tutoriais`} className="inline-flex items-center gap-1 self-start text-[15px] font-semibold text-rose-700">
          <ChevronLeft className="w-4 h-4" /> Tutoriais
        </Link>
        <div>
          <h1 className="font-serif-pro font-bold text-2xl text-ink leading-tight">Recursos Pro</h1>
          <p className="text-[15px] text-ink-soft mt-1">Como usar a ficha da cliente, o cartão fidelidade e o sinal contra falta.</p>
        </div>
        <TutorialsList slug={slug} group="pro" />
      </main>
    </>
  );
}
