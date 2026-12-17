import React from 'react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Crown } from 'lucide-react';
import { getProfessionalSessionSlug } from '@/lib/professional-session';

export const metadata: Metadata = {
  title: 'LashAgenda Pro — LashAgenda',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

/** Página de obrigado do produto "LashAgenda Pro" na Cakto (parte 2, P4).
 *  Diferente de `/ativando` (compra a partir da prévia): quem compra o Pro já
 *  usa o app. Com a sessão do app neste navegador, leva para a tela do Pro,
 *  que espera o aviso da Cakto e mostra o Pro ativo. Sem sessão (ex.: comprou
 *  num navegador fora do app instalado), só pede para voltar ao app. Sem pixel. */
export default async function ProAtivadoPage() {
  const slug = await getProfessionalSessionSlug();
  if (slug) redirect(`/app/${slug}/pro?ativado=1`);

  return (
    <main className="min-h-screen bg-cream text-ink font-body-pro flex items-center justify-center px-6">
      <div className="max-w-sm w-full rounded-2xl bg-surface border border-linen p-6 text-center flex flex-col items-center gap-3">
        <span className="w-14 h-14 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center">
          <Crown className="w-7 h-7" />
        </span>
        <h1 className="font-serif-pro font-bold text-2xl">Pagamento recebido!</h1>
        <p className="text-[15px] text-ink-soft leading-relaxed">
          Volte para o app do LashAgenda: o Pro aparece liberado lá em instantes, sem precisar fazer mais nada.
        </p>
        <a href="/entrar" className="mt-2 h-12 w-full rounded-xl bg-rose-600 text-white text-[15px] font-bold flex items-center justify-center">
          Abrir o LashAgenda
        </a>
      </div>
    </main>
  );
}
