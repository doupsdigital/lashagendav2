import React from 'react';
import { BarChart3, ClipboardList, Crown, Gift, Lock, Wallet } from 'lucide-react';
import { applyAdOrigin, type CheckoutRef } from '@/lib/ad-origin';
import { CAKTO_PRO_CHECKOUT_URL } from '@/lib/cakto-checkout';
import { CAKTO_PRO_MENSAL_PRICE } from '@/lib/pricing';
import { supportWhatsappUrl } from '@/lib/support';
import { trialDaysLeft } from '@/lib/trial-rules';

/** Checkout do Pro com o `sck` do estúdio (a compra cai neste estúdio). Sem
 *  o link configurado, cai no WhatsApp do suporte — o botão nunca fica morto
 *  (mesmo padrão do `CaktoPlanCard`). */
export function proCheckoutUrl(checkoutRef: CheckoutRef): string {
  if (!CAKTO_PRO_CHECKOUT_URL) return supportWhatsappUrl('Oi! Quero assinar o LashAgenda Pro.');
  const url = new URL(CAKTO_PRO_CHECKOUT_URL);
  if (checkoutRef.code) url.searchParams.set('sck', checkoutRef.code);
  applyAdOrigin(url, checkoutRef.origin);
  return url.toString();
}

const brl = (v: number) => v.toFixed(2).replace('.', ',');

interface ProUpgradeProps {
  /** Vai no `sck` do checkout (o `cakto_checkout_ref` do estúdio). */
  checkoutRef: CheckoutRef;
  /** Qual recurso trouxe ela até aqui — muda só o título. */
  from?: 'ficha' | 'relatorios';
  /** Fim do teste grátis; ausente para quem não está no teste. */
  trialEndsAt?: string | null;
}

const TITLE: Record<NonNullable<ProUpgradeProps['from']> | 'pro', string> = {
  ficha: 'A ficha da cliente é do LashAgenda Pro',
  relatorios: 'Os relatórios são do LashAgenda Pro',
  pro: 'LashAgenda Pro',
};

/** Tela do Pro (parte 2, P2 — docs/plano/PARTE2_PLANO_PRO.md). Aparece no
 *  lugar de tudo que é só do Pro. Fica só dentro do app (sem pixel): aqui
 *  pode citar a ficha da cliente, mas nunca "anamnese" (regra de saúde). */
export const ProUpgrade: React.FC<ProUpgradeProps> = ({ checkoutRef, from, trialEndsAt }) => (
  <section className="rounded-2xl bg-surface border border-linen p-5 flex flex-col gap-4">
    <div className="flex items-center gap-3">
      <span className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
        <Crown className="w-6 h-6" />
      </span>
      <div className="min-w-0">
        <p className="text-[13px] font-bold uppercase tracking-wider text-rose-600">Plano Pro</p>
        <h2 className="font-serif-pro font-bold text-[19px] leading-tight text-ink">{TITLE[from ?? 'pro']}</h2>
      </div>
    </div>

    <ul className="flex flex-col gap-3">
      <li className="flex gap-3">
        <ClipboardList className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
        <span className="text-[15px] text-ink">
          <strong>Ficha da cliente</strong>
          <span className="block text-ink-soft">Ficha técnica (curvatura, espessura, mapping) e os cuidados de cada cliente, com a autorização dela.</span>
        </span>
      </li>
      <li className="flex gap-3">
        <BarChart3 className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
        <span className="text-[15px] text-ink">
          <strong>Relatórios</strong>
          <span className="block text-ink-soft">Faturamento, atendimentos e clientes em qualquer período.</span>
        </span>
      </li>
      <li className="flex gap-3">
        <Wallet className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
        <span className="text-[15px] text-ink">
          <strong>Sinal contra falta</strong>
          <span className="block text-ink-soft">Se quiser, peça um sinal por Pix para garantir o horário. Você liga e desliga quando quiser.</span>
        </span>
      </li>
      <li className="flex gap-3">
        <Gift className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
        <span className="text-[15px] text-ink">
          <strong>Cartão fidelidade</strong>
          <span className="block text-ink-soft">A cada tantos atendimentos, a cliente ganha um prêmio que você escolhe. O app conta sozinho.</span>
        </span>
      </li>
    </ul>

    <a
      href={proCheckoutUrl(checkoutRef)}
      target="_blank"
      rel="noopener noreferrer"
      className="h-12 rounded-xl bg-rose-600 text-white text-[15px] font-bold flex items-center justify-center gap-2 active:scale-95 transition"
    >
      <Crown className="w-5 h-5" /> Quero o Pro · R$ {brl(CAKTO_PRO_MENSAL_PRICE)}/mês
    </a>
    <p className="text-sm text-ink-soft text-center">Cancele quando quiser. Tudo do seu plano atual continua igual.</p>
    {trialEndsAt === undefined ? (
      <p className="text-sm text-ink-soft text-center">Já paga o Mensal? A gente cancela ele pra você: você não paga os dois.</p>
    ) : (
      trialDaysLeft(trialEndsAt) > 0 && <p className="text-sm text-ink-soft text-center">Os dias que faltam do seu teste são somados.</p>
    )}
    {from === 'ficha' && (
      <p className="text-sm text-ink-soft flex items-start gap-2">
        <Lock className="w-4 h-4 shrink-0 mt-0.5" />
        Nada é apagado: fichas que você já preencheu ficam guardadas e voltam assim que o Pro for ativado.
      </p>
    )}
  </section>
);
