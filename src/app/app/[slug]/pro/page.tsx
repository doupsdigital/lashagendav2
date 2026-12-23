import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BarChart3, ChevronRight, Crown, Gift, Users, Wallet } from 'lucide-react';
import { getStudioForProfessionalApp } from '@/lib/studio-service';
import { isProfessionalRequestAuthorized } from '@/lib/professional-session';
import { PageTitleBar } from '@/components/app-shell/PageTitleBar';
import { ProUpgrade } from '@/components/billing/ProUpgrade';
import { ProActivationWaiter } from '@/components/billing/ProActivationWaiter';

interface ProPageProps {
  params: Promise<{ slug: string }>;
  /** `?ativado=1`: voltou do checkout do Pro (`/pro-ativado`). */
  searchParams: Promise<{ ativado?: string }>;
}

/** Tela do LashAgenda Pro (parte 2, P3): o "Conheça o Pro" do card "Meu
 *  plano" e, depois, o item do menu lateral. Só dentro do app (sem pixel). */
export default async function ProPage({ params, searchParams }: ProPageProps) {
  const { slug } = await params;
  const { ativado } = await searchParams;
  if (!(await isProfessionalRequestAuthorized(slug))) return null;
  const order = await getStudioForProfessionalApp(slug);
  if (!order) notFound();

  return (
    <>
      <PageTitleBar title="LashAgenda Pro" icon={<Crown className="w-5 h-5 text-ink-soft" />} slug={slug} />
      <main className="max-w-md mx-auto px-5 pt-6 pb-6 flex flex-col gap-4">
        {order.has_pro ? (
          <section className="rounded-2xl bg-surface border border-linen p-5 flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <span className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <Crown className="w-6 h-6" />
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-bold uppercase tracking-wider text-emerald-600">Ativo</p>
                <h2 className="font-serif-pro font-bold text-[19px] leading-tight text-ink">Você tem o LashAgenda Pro</h2>
              </div>
            </div>
            <Link href={`/app/${slug}/clientes`} className="flex items-center gap-3 rounded-xl border border-linen px-3.5 py-3">
              <Users className="w-5 h-5 text-rose-600 shrink-0" />
              <span className="flex-1 text-[15px] text-ink">
                <strong>Ficha da cliente</strong>
                <span className="block text-[13px] text-ink-soft">Abra uma cliente e toque em “Ficha da cliente”.</span>
              </span>
              <ChevronRight className="w-4 h-4 text-ink-faint shrink-0" />
            </Link>
            <Link href={`/app/${slug}/relatorios`} className="flex items-center gap-3 rounded-xl border border-linen px-3.5 py-3">
              <BarChart3 className="w-5 h-5 text-rose-600 shrink-0" />
              <span className="flex-1 text-[15px] text-ink">
                <strong>Relatórios</strong>
                <span className="block text-[13px] text-ink-soft">Faturamento, atendimentos e clientes por período.</span>
              </span>
              <ChevronRight className="w-4 h-4 text-ink-faint shrink-0" />
            </Link>
            <Link href={`/app/${slug}/config#sinal`} className="flex items-center gap-3 rounded-xl border border-linen px-3.5 py-3">
              <Wallet className="w-5 h-5 text-rose-600 shrink-0" />
              <span className="flex-1 text-[15px] text-ink">
                <strong>Sinal contra falta</strong>
                <span className="block text-[13px] text-ink-soft">Ligue em Configurações → Sinal contra falta.</span>
              </span>
              <ChevronRight className="w-4 h-4 text-ink-faint shrink-0" />
            </Link>
            <Link href={`/app/${slug}/config#fidelidade`} className="flex items-center gap-3 rounded-xl border border-linen px-3.5 py-3">
              <Gift className="w-5 h-5 text-rose-600 shrink-0" />
              <span className="flex-1 text-[15px] text-ink">
                <strong>Cartão fidelidade</strong>
                <span className="block text-[13px] text-ink-soft">Ligue em Configurações → Cartão fidelidade.</span>
              </span>
              <ChevronRight className="w-4 h-4 text-ink-faint shrink-0" />
            </Link>
          </section>
        ) : ativado === '1' ? (
          <ProActivationWaiter />
        ) : (
          <ProUpgrade checkoutRef={order.cakto_checkout_ref} trialEndsAt={order.plan_status === 'trial' ? order.paid_until : undefined} />
        )}
      </main>
    </>
  );
}
