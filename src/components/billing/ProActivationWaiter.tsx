'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Crown, Loader2 } from 'lucide-react';
import { supportWhatsappUrl } from '@/lib/support';

const INTERVAL_MS = 4000;
const SLOW_AFTER_MS = 90_000;

/** Volta do checkout do Pro (`/pro-ativado` → `/app/<slug>/pro?ativado=1`)
 *  antes de o aviso da Cakto chegar: recarrega a tela de tempos em tempos
 *  até o Pro aparecer. Depois de 1,5 min, oferece o suporte. */
export const ProActivationWaiter: React.FC = () => {
  const router = useRouter();
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const started = Date.now();
    const id = setInterval(() => {
      if (Date.now() - started > SLOW_AFTER_MS) setSlow(true);
      router.refresh();
    }, INTERVAL_MS);
    return () => clearInterval(id);
  }, [router]);

  return (
    <section className="rounded-2xl bg-surface border border-linen p-6 flex flex-col items-center text-center gap-3">
      <span className="w-14 h-14 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center">
        <Crown className="w-7 h-7" />
      </span>
      <h2 className="font-serif-pro font-bold text-xl text-ink">Confirmando seu pagamento…</h2>
      <p className="text-[15px] text-ink-soft leading-relaxed">
        Assim que a Cakto confirmar, o Pro aparece liberado aqui. No Pix e no cartão costuma levar poucos segundos.
      </p>
      <Loader2 className="w-6 h-6 text-rose-600 animate-spin" />
      {slow && (
        <a
          href={supportWhatsappUrl('Oi! Assinei o LashAgenda Pro e ainda não liberou.')}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[14px] font-semibold text-rose-600 underline underline-offset-2"
        >
          Está demorando? Fale com a gente
        </a>
      )}
    </section>
  );
};
