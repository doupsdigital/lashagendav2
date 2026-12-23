import React from 'react';
import { notFound, redirect } from 'next/navigation';
import { BookOpen, CalendarHeart, ExternalLink, Sparkles } from 'lucide-react';
import { getStudioForProfessionalApp } from '@/lib/studio-service';
import { isProfessionalRequestAuthorized } from '@/lib/professional-session';
import { PageTitleBar } from '@/components/app-shell/PageTitleBar';
import { FOR_YOU_AVAILABLE, forYouUrl, type ForYouProduct } from '@/lib/for-you-products';

interface ParaVocePageProps {
  params: Promise<{ slug: string }>;
}

const ICONS: Record<ForYouProduct['key'], React.ElementType> = {
  'manual-lash': BookOpen,
  'agenda-lotada': CalendarHeart,
  lashbox: Sparkles,
};

/** Vitrine "Para você" (parte 2, seção 6): outros produtos da dona, só pelo
 *  menu lateral. Cada card leva à página de vendas, fora do app. */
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
          <h1 className="font-serif-pro font-bold text-2xl text-ink leading-tight">Mais para o seu trabalho</h1>
          <p className="text-[15px] text-ink-soft mt-1">Outros produtos feitos para lash designers.</p>
        </div>

        {FOR_YOU_AVAILABLE.map((p) => {
          const Icon = ICONS[p.key];
          return (
            <section key={p.key} className="overflow-hidden rounded-3xl bg-surface border border-linen">
              <div className="h-14" style={{ background: `linear-gradient(120deg, ${p.gradient[0]}, ${p.gradient[1]})` }} />
              <div className="px-5 pb-5">
                <div
                  className="-mt-6 w-12 h-12 rounded-2xl border-[3px] border-surface flex items-center justify-center"
                  style={{ background: p.tileBg, color: p.tileInk }}
                >
                  <Icon className="w-6 h-6" />
                </div>
                <h2 className="mt-3 text-[18px] font-bold text-ink">{p.name}</h2>
                <p className="mt-1 text-[15px] leading-snug text-ink-soft">{p.description}</p>
                <div className="mt-4 flex items-center justify-between gap-3">
                  <span className="text-[16px] font-bold text-rose-700">{p.price}</span>
                  <a
                    href={forYouUrl(p)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-12 px-6 rounded-full bg-rose-600 text-white text-[15px] font-bold inline-flex items-center gap-2 active:scale-95 transition"
                  >
                    Conhecer <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              </div>
            </section>
          );
        })}
      </main>
    </>
  );
}
