'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ChevronDown, ChevronRight, CreditCard, QrCode, AlertTriangle, Crown } from 'lucide-react';
import type { CheckoutRef } from '@/lib/ad-origin';
import { checkoutUrl } from '@/lib/cakto-checkout';
import { CAKTO_ANUAL_PRICE, CAKTO_MENSAL_PRICE, CAKTO_PRO_MENSAL_PRICE } from '@/lib/pricing';
import { trialDaysLeft } from '@/lib/trial-rules';
import { proCheckoutUrl } from './ProUpgrade';
import { SUPPORT_WHATSAPP } from '@/lib/support';
import type { PlanStatus } from '@/types/studio';

interface CaktoPlanCardProps {
  plan: 'mensal' | 'anual' | null;
  status: PlanStatus;
  paidUntil: string | null;
  checkoutRef: CheckoutRef;
  slug: string;
  /** Pro pago pela Cakto até (parte 2). Já teve Pro = renovar oferece o Pro. */
  proUntil: string | null;
  /** Tem o Pro agora (pago ou liberado à mão) — esconde o "Conhecer o Pro". */
  hasPro: boolean;
}

/** Mesma folga do servidor (`CAKTO_GRACE_MS`, `src/lib/cakto.ts` — arquivo
 *  server-only, por isso repetido aqui). Só decide o texto do card. */
const GRACE_MS = 3 * 24 * 60 * 60 * 1000;
const RENEW_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;
/** Portal da Cakto onde a assinante vê, altera ou cancela a assinatura
 *  sozinha, entrando com o e-mail da compra (central de ajuda da Cakto,
 *  conferido em 2026-11-18). O WhatsApp do suporte fica como reserva. */
const CAKTO_SUBSCRIPTION_PORTAL_URL = 'https://assinatura.cakto.com.br/';

function brl(value: number) {
  return value.toFixed(2).replace('.', ',');
}

function formatDate(iso: string, withYear: boolean) {
  return new Date(iso).toLocaleDateString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    ...(withYear ? { year: 'numeric' } : {}),
  });
}

/** Card "Meu plano" do Início (assinatura Cakto): plano, situação e "como
 *  cancelar". Renovar/reativar usa o checkout da Cakto com o `sck` do
 *  estúdio — o webhook estende o `paid_until` deste mesmo estúdio. */
export const CaktoPlanCard: React.FC<CaktoPlanCardProps> = ({ plan, status, paidUntil, checkoutRef, slug, proUntil, hasPro }) => {
  const [showCancel, setShowCancel] = useState(false);
  const now = Date.now();
  const paidUntilMs = paidUntil ? new Date(paidUntil).getTime() : 0;
  const lapsed = !paidUntil || paidUntilMs + GRACE_MS < now;
  // Pro pago valendo (com a folga): o card fala do Pro.
  const proUntilMs = proUntil ? new Date(proUntil).getTime() : 0;
  const isPro = proUntilMs > 0 && proUntilMs + GRACE_MS >= now;
  const isAnual = plan === 'anual' && !isPro;
  const untilLabel = paidUntil ? formatDate(paidUntil, true) : '';

  const reactivateButtons = (
    <div className="flex flex-col gap-2 mt-4">
      {proUntil && (
        <a
          href={proCheckoutUrl(checkoutRef)}
          className="h-12 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[15px] font-bold flex items-center justify-center gap-2 transition-colors"
        >
          <Crown className="w-4 h-4" />
          LashAgenda Pro · R$ {brl(CAKTO_PRO_MENSAL_PRICE)}/mês
        </a>
      )}
      <a
        href={checkoutUrl('anual', checkoutRef)}
        className="h-12 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[15px] font-bold flex items-center justify-center gap-2 transition-colors"
      >
        <QrCode className="w-4 h-4" />
        Anual no Pix · R$ {brl(CAKTO_ANUAL_PRICE)}
      </a>
      <a
        href={checkoutUrl('mensal', checkoutRef)}
        className="h-12 rounded-xl border-2 border-rose-600 text-rose-600 text-[15px] font-bold flex items-center justify-center gap-2"
      >
        <CreditCard className="w-4 h-4" />
        Mensal no cartão ou Pix · R$ {brl(CAKTO_MENSAL_PRICE)}
      </a>
    </div>
  );

  // Teste grátis (2026-12-23): rodando ou acabado, com o caminho para assinar.
  if (status === 'trial') {
    const days = trialDaysLeft(paidUntil, now);
    const ended = days <= 0;
    return (
      <div className="rounded-2xl p-5 bg-rose-50 border-2 border-rose-300">
        <p className="font-bold text-[17px] text-rose-800">
          {ended ? 'Seu teste acabou' : days === 1 ? 'Último dia do seu teste grátis' : `Seu teste grátis: faltam ${days} dias`}
        </p>
        <p className="text-[15px] text-rose-800/80 mt-1.5 leading-relaxed">
          {ended
            ? 'Seu catálogo saiu do ar e o app ficou só para consulta. Assine e tudo volta na hora, do jeito que você deixou. Guardamos tudo por 30 dias depois do fim.'
            : 'Já gostou? Assine agora: os dias que faltam do teste são somados ao seu plano e você garante o preço de lançamento.'}
        </p>
        <a
          href={checkoutUrl('mensal', checkoutRef)}
          className="mt-4 min-h-12 px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[15px] font-bold flex items-center justify-center gap-2 text-center transition-colors"
        >
          <CreditCard className="w-4 h-4 shrink-0" />
          {ended ? 'Assinar' : 'Gostei, quero ativar'} · R$ {brl(CAKTO_MENSAL_PRICE)}/mês
        </a>
        <a
          href={checkoutUrl('anual', checkoutRef)}
          className="mt-2 h-12 rounded-xl border-2 border-rose-600 text-rose-600 text-[15px] font-bold flex items-center justify-center gap-2"
        >
          <QrCode className="w-4 h-4" />
          Anual no Pix · R$ {brl(CAKTO_ANUAL_PRICE)}
        </a>
      </div>
    );
  }

  // Fora do ar (venceu, reembolso, renovação recusada há mais de 3 dias).
  if (lapsed) {
    return (
      <div className="rounded-2xl p-5 bg-rose-50 border-2 border-rose-300">
        <p className="flex items-center gap-2 font-bold text-[17px] text-rose-800">
          <AlertTriangle className="w-5 h-5" />
          Seu acesso venceu
        </p>
        <p className="text-[15px] text-rose-800/80 mt-1.5 leading-relaxed">
          Seu catálogo saiu do ar e o app ficou só para consulta: você vê sua agenda e suas clientes, mas não consegue
          mudar nada. Renove e tudo volta na hora, do jeito que você deixou. Nada foi apagado.
        </p>
        {paidUntil && <p className="text-[13px] text-rose-800/70 mt-2">Venceu em {untilLabel}.</p>}
        {reactivateButtons}
      </div>
    );
  }

  // Renovação do mensal não paga/recusada (ainda dentro da folga).
  if (status === 'suspended') {
    return (
      <div className="rounded-2xl p-5 bg-amber-50 border-2 border-amber-300">
        <p className="flex items-center gap-2 font-bold text-[17px] text-amber-900">
          <AlertTriangle className="w-5 h-5" />
          O pagamento da mensalidade não passou
        </p>
        <p className="text-[15px] text-amber-900/80 mt-1.5 leading-relaxed">
          Seu LashAgenda continua funcionando até {formatDate(new Date(paidUntilMs + GRACE_MS).toISOString(), false)}. Pra não parar, ative de novo:
        </p>
        {reactivateButtons}
      </div>
    );
  }

  // Cancelou: continua no ar até o fim do período pago.
  if (status === 'canceled') {
    return (
      <div className="rounded-2xl p-5 bg-surface border border-linen">
        <p className="font-bold text-[17px] text-ink">Assinatura cancelada</p>
        <p className="text-[15px] text-ink-soft mt-1.5 leading-relaxed">
          Seu LashAgenda continua funcionando até <strong className="text-ink">{untilLabel}</strong>. Mudou de ideia? É só ativar de novo:
        </p>
        {reactivateButtons}
      </div>
    );
  }

  const nearEnd = isAnual && paidUntilMs - now < RENEW_WINDOW_MS;

  return (
    <div className="rounded-2xl p-5 bg-surface border border-linen">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
          <Crown className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <p className="font-bold text-[17px] text-ink leading-tight">
            {isPro ? 'LashAgenda Pro' : isAnual ? 'Plano Anual' : 'Plano Mensal'}{' '}
            <span className="text-emerald-600 text-sm font-bold">· ativo</span>
          </p>
          <p className="text-sm text-ink-soft mt-0.5">
            {isPro
              ? `R$ ${brl(CAKTO_PRO_MENSAL_PRICE)}/mês · renova por volta de ${formatDate(proUntil as string, false)}`
              : isAnual
                ? `Pago até ${untilLabel} · Pix, não renova sozinho`
                : `R$ ${brl(CAKTO_MENSAL_PRICE)}/mês · renova por volta de ${paidUntil ? formatDate(paidUntil, false) : ''}`}
          </p>
        </div>
      </div>

      {nearEnd && (
        <a
          href={checkoutUrl('anual', checkoutRef)}
          className="mt-4 h-12 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[15px] font-bold flex items-center justify-center gap-2 transition-colors"
        >
          <QrCode className="w-4 h-4" />
          Renovar por mais 1 ano · R$ {brl(CAKTO_ANUAL_PRICE)}
        </a>
      )}

      {!hasPro && (
        <Link
          href={`/app/${slug}/pro`}
          className="mt-3 flex items-center gap-3 rounded-xl bg-rose-50 border border-rose-100 px-3.5 py-3 transition-transform active:scale-[0.98]"
        >
          <Crown className="w-5 h-5 text-rose-600 shrink-0" />
          <span className="flex-1 min-w-0">
            <span className="block text-[15px] font-bold text-ink leading-tight">Conheça o LashAgenda Pro</span>
            <span className="block text-[13px] text-ink-soft mt-0.5">Ficha da cliente, relatórios e mais</span>
          </span>
          <ChevronRight className="w-4 h-4 text-rose-400 shrink-0" />
        </Link>
      )}

      {!isAnual && (
        <div className="mt-3 border-t border-linen pt-3">
          <button
            type="button"
            onClick={() => setShowCancel((v) => !v)}
            aria-expanded={showCancel}
            className="w-full flex items-center justify-between text-[14px] font-semibold text-ink-soft"
          >
            Como cancelar
            <ChevronDown className={`w-4 h-4 transition-transform ${showCancel ? 'rotate-180' : ''}`} />
          </button>
          {showCancel && (
            <div className="mt-2 text-[14px] text-ink-soft leading-relaxed">
              <p>
                Você pode cancelar quando quiser, <strong className="text-ink">sem multa e sem fidelidade</strong>. Seu LashAgenda continua
                funcionando até o fim do mês que você já pagou.
              </p>
              <p className="mt-2">
                É só entrar no portal de assinaturas da Cakto com o <strong className="text-ink">e-mail que você usou na compra</strong>.
              </p>
              <a
                href={CAKTO_SUBSCRIPTION_PORTAL_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex h-10 px-4 rounded-xl border border-linen text-ink text-[14px] font-bold items-center"
              >
                Abrir portal de assinaturas
              </a>
              <a
                href={`https://wa.me/${SUPPORT_WHATSAPP}?text=${encodeURIComponent(isPro ? 'Oi! Quero cancelar a assinatura do meu LashAgenda Pro.' : 'Oi! Quero cancelar a assinatura mensal do meu LashAgenda.')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 block text-[13px] font-semibold text-rose-600 underline underline-offset-2"
              >
                Não conseguiu? Fale com a gente
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
