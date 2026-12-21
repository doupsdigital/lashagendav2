'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Gift } from 'lucide-react';
import { remainingLabel, type LoyaltyCard } from '@/lib/clients/loyalty';

interface LoyaltyStampCardProps {
  slug: string;
  clientId: string;
  card: LoyaltyCard;
  reward: string;
  /** Mais enxuto (detalhe do agendamento na Agenda). */
  compact?: boolean;
  onRedeemed?: () => void;
}

/** Cartão de selos da cliente (Pro, parte 2 H) e o botão "Prêmio usado".
 *  A confirmação é na própria tela (sem alert/confirm do navegador). */
export const LoyaltyStampCard: React.FC<LoyaltyStampCardProps> = ({ slug, clientId, card, reward, compact = false, onRedeemed }) => {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [current, setCurrent] = useState(card);
  const [redeemed, setRedeemed] = useState(false);

  const redeem = async () => {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/professional/loyalty/redeem', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, clientId }),
      });
      const json = await res.json();
      if (!json.success) {
        setError(json.message || 'Não foi possível salvar. Tente de novo.');
        return;
      }
      setCurrent(json.card);
      setRedeemed(true);
      setConfirming(false);
      onRedeemed?.();
      router.refresh();
    } catch {
      setError('Falha na conexão. Tente de novo.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <LoyaltyStampCardView
      card={current}
      reward={reward}
      compact={compact}
      confirming={confirming}
      saving={saving}
      error={error}
      redeemed={redeemed}
      onAskRedeem={() => {
        setError(null);
        setConfirming(true);
      }}
      onCancelRedeem={() => setConfirming(false)}
      onRedeem={redeem}
    />
  );
};

/** A tela do cartão de selos, sem estado nem gravação (2026-12-21): o
 *  `LoyaltyStampCard` controla; o tutorial Pro "Cartão fidelidade" usa esta
 *  mesma tela. */
export function LoyaltyStampCardView({
  card: current,
  reward,
  compact = false,
  confirming,
  saving,
  error,
  redeemed,
  onAskRedeem,
  onCancelRedeem,
  onRedeem,
}: {
  card: LoyaltyCard;
  reward: string;
  compact?: boolean;
  confirming: boolean;
  saving: boolean;
  error: string | null;
  redeemed: boolean;
  onAskRedeem: () => void;
  onCancelRedeem: () => void;
  onRedeem: () => void;
}) {
  const filled = Math.min(current.stamps, current.goal);

  return (
    <div className={`rounded-2xl border px-4 py-3 flex flex-col gap-3 ${current.ready ? 'bg-amber-50 border-amber-200' : 'bg-surface border-linen'}`}>
      <div className="flex items-center gap-3">
        <span
          className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${current.ready ? 'bg-amber-100 text-amber-700' : 'bg-rose-50 text-rose-600'}`}
        >
          <Gift className="w-5 h-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-bold text-ink">{current.ready ? '🎁 Ganhou o prêmio!' : 'Cartão fidelidade'}</span>
          <span className="block text-sm text-ink-soft">
            {current.ready ? reward : `${filled} de ${current.goal} · ${remainingLabel(current.remaining)} para ganhar ${reward}`}
          </span>
        </span>
      </div>

      {!compact && (
        <div className="flex flex-wrap gap-1.5" aria-label={`${filled} de ${current.goal} selos`}>
          {Array.from({ length: current.goal }, (_, i) => (
            <span
              key={i}
              className={`w-6 h-6 rounded-full border-2 ${i < filled ? (current.ready ? 'bg-amber-400 border-amber-400' : 'bg-rose-500 border-rose-500') : 'border-linen bg-white'}`}
            />
          ))}
        </div>
      )}

      {redeemed && <p className="text-[14px] text-emerald-800">Prêmio usado. O cartão começou de novo.</p>}

      {current.ready &&
        (confirming ? (
          <div className="flex flex-col gap-2">
            <p className="text-[14px] text-ink">A cliente já usou o prêmio? O cartão dela começa de novo.</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onCancelRedeem}
                disabled={saving}
                className="h-11 rounded-xl border border-linen bg-surface text-ink text-[15px] font-semibold"
              >
                Voltar
              </button>
              <button
                type="button"
                data-action="redeem-confirm"
                onClick={onRedeem}
                disabled={saving}
                className="h-11 rounded-xl bg-amber-500 text-white text-[15px] font-bold disabled:opacity-60"
              >
                {saving ? 'Salvando…' : 'Sim, usou'}
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            data-action="redeem-ask"
            onClick={onAskRedeem}
            className="h-11 rounded-xl bg-amber-500 text-white text-[15px] font-bold active:scale-95 transition"
          >
            Prêmio usado
          </button>
        ))}

      {error && <p className="text-[14px] text-rose-700">{error}</p>}
    </div>
  );
}
