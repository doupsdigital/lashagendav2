import { Lock, Sparkles } from 'lucide-react';
import type { CheckoutRef } from '@/lib/ad-origin';
import { checkoutUrl } from '@/lib/cakto-checkout';
import { trialDaysLeft, trialDaysLeftLabel } from '@/lib/trial-rules';

/** Faixa do teste grátis (2026-12-23), em todas as telas do app: quantos dias
 *  faltam e o botão que abre direto o checkout do Mensal na Cakto (o Anual fica
 *  no cartão "Meu plano" do Início). */
export function TrialBanner({ checkoutRef, endsAt }: { checkoutRef: CheckoutRef; endsAt: string | null }) {
  const days = trialDaysLeft(endsAt);
  const ended = days <= 0;
  const Icon = ended ? Lock : Sparkles;
  return (
    <div data-trial-banner={ended ? 'ended' : 'live'} className="print:hidden bg-rose-600 text-white">
      <div className="max-w-md mx-auto px-5 py-2.5 flex items-center gap-3">
        <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
        <p className="flex-1 min-w-0 text-[13px] leading-snug">
          {ended ? (
            <>
              <strong>Seu teste acabou.</strong> O app está só para consulta.
            </>
          ) : (
            <>
              <strong>Teste grátis:</strong> {trialDaysLeftLabel(days)}
            </>
          )}
        </p>
        <a
          href={checkoutUrl('mensal', checkoutRef)}
          className="shrink-0 h-9 px-3 rounded-lg bg-white text-rose-700 text-[13px] font-bold flex items-center"
        >
          {ended ? 'Assinar' : 'Gostei, quero ativar'}
        </a>
      </div>
    </div>
  );
}
