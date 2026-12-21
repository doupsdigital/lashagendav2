'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, Crown, Minus, Plus } from 'lucide-react';
import { LOYALTY_GOAL_MAX, LOYALTY_GOAL_MIN, MAX_LOYALTY_REWARD, type LoyaltySettings } from '@/lib/clients/loyalty';

interface LoyaltySectionProps {
  slug: string;
  initial: LoyaltySettings;
  hasPro: boolean;
  /** Serviços ativos do catálogo: ela marca quais contam selo. */
  services: { id: string; title: string }[];
}

export interface LoyaltyFormState {
  enabled: boolean;
  goal: number;
  reward: string;
  serviceIds: string[];
}

type Form = LoyaltyFormState;

const toForm = (s: LoyaltySettings): Form => ({ enabled: s.enabled, goal: s.goal, reward: s.reward, serviceIds: [...s.serviceIds].sort() });

const dateLabel = (iso: string) => new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });

/** Cartão fidelidade (Pro, parte 2 H — docs/plano/PARTE2_PLANO_PRO.md).
 *  Desligado por padrão. Sem o Pro, mostra o convite. */
export const LoyaltySection: React.FC<LoyaltySectionProps> = ({ slug, initial, hasPro, services }) => {
  const router = useRouter();
  const [form, setForm] = useState<Form>(() => toForm(initial));
  const [saved, setSaved] = useState<Form>(() => toForm(initial));
  const [startedAt, setStartedAt] = useState<string | null>(initial.startedAt);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<{ field?: string; message: string } | null>(null);

  if (!hasPro) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-[15px] text-ink-soft leading-snug">
          A cada tantos atendimentos, a cliente ganha um prêmio que você escolhe. O app conta sozinho e avisa quando ela completar o cartão.
        </p>
        <Link
          href={`/app/${slug}/pro`}
          className="h-12 rounded-xl bg-rose-600 text-white text-[15px] font-bold flex items-center justify-center gap-2 active:scale-95 transition"
        >
          <Crown className="w-5 h-5" /> Disponível no LashAgenda Pro
        </Link>
      </div>
    );
  }

  const dirty = JSON.stringify(form) !== JSON.stringify(saved);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    setDone(false);
    if (error?.field === k) setError(null);
  };
  const toggleService = (id: string) =>
    set('serviceIds', (form.serviceIds.includes(id) ? form.serviceIds.filter((x) => x !== id) : [...form.serviceIds, id]).sort());

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/professional/loyalty', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, ...form }),
      });
      const json = await res.json();
      if (!json.success) {
        setError({ field: json.field, message: json.message || 'Não foi possível salvar. Tente de novo.' });
        return;
      }
      const next = toForm(json.settings);
      setForm(next);
      setSaved(next);
      setStartedAt(json.settings.startedAt);
      setDone(true);
      router.refresh();
    } catch {
      setError({ message: 'Falha na conexão. Tente de novo.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <LoyaltyForm
      form={form}
      startedAt={startedAt}
      services={services}
      saving={saving}
      done={done}
      dirty={dirty}
      error={error}
      onChange={set}
      onToggleService={toggleService}
      onSave={save}
    />
  );
};

export interface LoyaltyFormProps {
  form: LoyaltyFormState;
  startedAt: string | null;
  services: { id: string; title: string }[];
  saving: boolean;
  done: boolean;
  dirty: boolean;
  error: { field?: string; message: string } | null;
  onChange: <K extends keyof LoyaltyFormState>(k: K, v: LoyaltyFormState[K]) => void;
  onToggleService: (id: string) => void;
  onSave: () => void;
}

/** A tela do cartão fidelidade na Config, sem estado nem gravação
 *  (2026-12-21): o `LoyaltySection` controla e salva; o tutorial Pro
 *  "Cartão fidelidade" usa esta mesma tela. */
export function LoyaltyForm({
  form,
  startedAt,
  services,
  saving,
  done,
  dirty,
  error,
  onChange: set,
  onToggleService: toggleService,
  onSave: save,
}: LoyaltyFormProps) {
  const errFor = (k: keyof Form) => (error?.field === k ? error.message : undefined);
  const stepClass =
    'w-12 h-12 rounded-xl border border-linen bg-surface text-ink flex items-center justify-center active:scale-95 transition disabled:opacity-40';

  return (
    <div className="flex flex-col gap-5">
      <p className="text-[15px] text-ink-soft leading-snug">
        O app conta sozinho os atendimentos <strong className="text-ink">concluídos</strong> com os serviços que você marcar. Quando a cliente
        completa o cartão, aparece <strong className="text-ink">🎁 Ganhou o prêmio</strong> no perfil dela e na Agenda. A cliente vê o cartão no
        link do agendamento dela.
      </p>

      <button
        type="button"
        role="switch"
        data-action="loyalty-switch"
        aria-checked={form.enabled}
        onClick={() => set('enabled', !form.enabled)}
        className="flex items-center gap-3 self-start"
      >
        <span className={`w-12 h-7 rounded-full p-0.5 transition-colors ${form.enabled ? 'bg-rose-600' : 'bg-linen'}`}>
          <span className={`block w-6 h-6 rounded-full bg-white shadow transition-transform ${form.enabled ? 'translate-x-5' : ''}`} />
        </span>
        <span className="text-[15px] font-semibold text-ink">{form.enabled ? 'Cartão fidelidade: ligado' : 'Cartão fidelidade: desligado'}</span>
      </button>

      {form.enabled && (
        <>
          <div className="flex flex-col gap-1.5">
            <span className="text-[15px] font-bold text-ink">A cada quantos atendimentos?</span>
            <div className="flex items-center gap-3">
              <button type="button" aria-label="Menos" data-action="goal-minus" className={stepClass} disabled={form.goal <= LOYALTY_GOAL_MIN} onClick={() => set('goal', form.goal - 1)}>
                <Minus className="w-5 h-5" />
              </button>
              <span className="min-w-12 text-center text-2xl font-bold text-ink">{form.goal}</span>
              <button type="button" aria-label="Mais" data-action="goal-plus" className={stepClass} disabled={form.goal >= LOYALTY_GOAL_MAX} onClick={() => set('goal', form.goal + 1)}>
                <Plus className="w-5 h-5" />
              </button>
              <span className="text-[15px] text-ink-soft">atendimentos</span>
            </div>
            {errFor('goal') && <span className="text-[14px] text-rose-700">{errFor('goal')}</span>}
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="text-[15px] font-bold text-ink">A cliente ganha</span>
            <input
              value={form.reward}
              maxLength={MAX_LOYALTY_REWARD}
              placeholder="Ex.: uma manutenção grátis"
              data-field="reward"
              onChange={(e) => set('reward', e.target.value)}
              className={`w-full h-12 rounded-xl border bg-cream px-3 text-[16px] text-ink placeholder:text-ink-faint focus:outline-none focus:ring-2 focus:ring-rose-300 ${
                errFor('reward') ? 'border-rose-400' : 'border-linen'
              }`}
            />
            {errFor('reward') && <span className="text-[14px] text-rose-700">{errFor('reward')}</span>}
          </label>

          <div className="flex flex-col gap-1.5">
            <span className="text-[15px] font-bold text-ink">Quais serviços contam selo?</span>
            <span className="text-[14px] text-ink-soft -mt-1">Cada atendimento vale 1 selo, mesmo com mais de um serviço marcado.</span>
            {services.length === 0 ? (
              <p className="text-[14px] text-ink-soft">Você ainda não tem serviços no catálogo.</p>
            ) : (
              <div className="flex flex-col gap-2">
                {services.map((s) => {
                  const on = form.serviceIds.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      role="checkbox"
                      data-service={s.id}
                      aria-checked={on}
                      onClick={() => toggleService(s.id)}
                      className={`min-h-12 rounded-xl border px-3 py-2 flex items-center gap-3 text-left transition active:scale-[0.99] ${
                        on ? 'bg-rose-50 border-rose-300' : 'bg-surface border-linen'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-md border flex items-center justify-center shrink-0 ${
                          on ? 'bg-rose-600 border-rose-600 text-white' : 'bg-white border-linen'
                        }`}
                      >
                        {on && <Check className="w-4 h-4" />}
                      </span>
                      <span className="text-[15px] text-ink">{s.title}</span>
                    </button>
                  );
                })}
              </div>
            )}
            {errFor('serviceIds') && <span className="text-[14px] text-rose-700">{errFor('serviceIds')}</span>}
            <span className="text-[14px] text-ink-soft">Criou um serviço novo? Volte aqui para marcar se ele conta selo.</span>
          </div>

          <p className="text-[14px] text-ink-soft bg-cream border border-linen rounded-xl px-3.5 py-2.5">
            {startedAt
              ? `Contando os atendimentos desde ${dateLabel(startedAt)}.`
              : 'Começa a contar a partir de hoje: todas as clientes começam com o cartão vazio.'}
          </p>
        </>
      )}

      {error && !error.field && <p className="text-[14px] text-rose-700">{error.message}</p>}

      <button
        type="button"
        data-action="save-loyalty"
        onClick={save}
        disabled={saving || !dirty}
        className="h-12 rounded-xl bg-rose-600 text-white text-[15px] font-bold disabled:opacity-50 flex items-center justify-center gap-2"
      >
        {saving ? (
          'Salvando…'
        ) : done && !dirty ? (
          <>
            <Check className="w-4 h-4" /> Salvo
          </>
        ) : (
          'Salvar cartão fidelidade'
        )}
      </button>
    </div>
  );
}
