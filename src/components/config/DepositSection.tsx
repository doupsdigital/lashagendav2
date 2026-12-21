'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, Crown } from 'lucide-react';
import { DEPOSIT_DEADLINE_OPTIONS, MAX_PIX_KEY, type DepositSettings } from '@/lib/scheduling/deposit';

interface DepositSectionProps {
  slug: string;
  initial: DepositSettings;
  hasPro: boolean;
  /** WhatsApp em "Meu negócio": é para ele que a cliente manda o comprovante. */
  hasWhatsapp: boolean;
}

export interface DepositFormState {
  enabled: boolean;
  amount: string;
  pixKey: string;
  deadlineHours: number;
}

type Form = DepositFormState;

const toForm = (s: DepositSettings): Form => ({
  enabled: s.enabled,
  amount: s.amount === null ? '' : s.amount.toFixed(2).replace('.', ','),
  pixKey: s.pixKey,
  deadlineHours: s.deadlineHours,
});

const hoursLabel = (h: number) => (h === 24 ? '1 dia' : `${h}h`);

/** Sinal contra falta (Pro, parte 2 D — docs/plano/PARTE2_PLANO_PRO.md).
 *  Desligado por padrão. Sem o Pro, mostra o convite. */
export const DepositSection: React.FC<DepositSectionProps> = ({ slug, initial, hasPro, hasWhatsapp }) => {
  const router = useRouter();
  const [form, setForm] = useState<Form>(() => toForm(initial));
  const [saved, setSaved] = useState<Form>(() => toForm(initial));
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<{ field?: string; message: string } | null>(null);

  if (!hasPro) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-[15px] text-ink-soft leading-snug">
          Peça um sinal por Pix para garantir o horário e diminuir as faltas. A cliente vê o valor e a sua chave Pix logo depois de agendar.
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

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/professional/deposit', {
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
      setDone(true);
      router.refresh();
    } catch {
      setError({ message: 'Falha na conexão. Tente de novo.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <DepositForm
      form={form}
      hasWhatsapp={hasWhatsapp}
      saving={saving}
      done={done}
      dirty={dirty}
      error={error}
      onChange={set}
      onSave={save}
    />
  );
};

export interface DepositFormProps {
  form: DepositFormState;
  hasWhatsapp: boolean;
  saving: boolean;
  done: boolean;
  dirty: boolean;
  error: { field?: string; message: string } | null;
  onChange: <K extends keyof DepositFormState>(k: K, v: DepositFormState[K]) => void;
  onSave: () => void;
}

/** A tela do sinal na Config, sem estado nem gravação (2026-12-21): o
 *  `DepositSection` controla e salva; o tutorial Pro "Sinal contra falta"
 *  usa esta mesma tela. */
export function DepositForm({ form, hasWhatsapp, saving, done, dirty, error, onChange: set, onSave: save }: DepositFormProps) {
  const errFor = (k: keyof Form) => (error?.field === k ? error.message : undefined);
  const inputClass = (k: keyof Form) =>
    `w-full h-12 rounded-xl border bg-cream px-3 text-[16px] text-ink placeholder:text-ink-faint focus:outline-none focus:ring-2 focus:ring-rose-300 ${
      errFor(k) ? 'border-rose-400' : 'border-linen'
    }`;

  return (
    <div className="flex flex-col gap-5">
      <p className="text-[15px] text-ink-soft leading-snug">
        Ligado, todo agendamento que a cliente faz pelo catálogo fica <strong className="text-ink">aguardando sinal</strong>. Ela vê o valor e a sua
        chave Pix e manda o comprovante no seu WhatsApp. Quando o Pix cair, toque em <strong className="text-ink">Sinal recebido</strong> na Agenda.
        Os agendamentos que você marca não pedem sinal.
      </p>

      <button
        type="button"
        role="switch"
        data-action="deposit-switch"
        aria-checked={form.enabled}
        onClick={() => set('enabled', !form.enabled)}
        className="flex items-center gap-3 self-start"
      >
        <span className={`w-12 h-7 rounded-full p-0.5 transition-colors ${form.enabled ? 'bg-rose-600' : 'bg-linen'}`}>
          <span className={`block w-6 h-6 rounded-full bg-white shadow transition-transform ${form.enabled ? 'translate-x-5' : ''}`} />
        </span>
        <span className="text-[15px] font-semibold text-ink">{form.enabled ? 'Pedir sinal: ligado' : 'Pedir sinal: desligado'}</span>
      </button>

      {form.enabled && (
        <>
          <label className="flex flex-col gap-1.5">
            <span className="text-[15px] font-bold text-ink">Valor do sinal</span>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[16px] text-ink-soft">R$</span>
              <input
                inputMode="decimal"
                value={form.amount}
                placeholder="30,00"
                data-field="amount"
                onChange={(e) => set('amount', e.target.value.replace(/[^\d.,]/g, ''))}
                className={`${inputClass('amount')} pl-10`}
              />
            </div>
            {errFor('amount') && <span className="text-[14px] text-rose-700">{errFor('amount')}</span>}
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-[15px] font-bold text-ink">Sua chave Pix</span>
            <input
              value={form.pixKey}
              maxLength={MAX_PIX_KEY}
              placeholder="CPF, celular, e-mail ou chave aleatória"
              data-field="pixKey"
              onChange={(e) => set('pixKey', e.target.value)}
              className={inputClass('pixKey')}
            />
            {errFor('pixKey') && <span className="text-[14px] text-rose-700">{errFor('pixKey')}</span>}
          </label>

          <div className="flex flex-col gap-1.5">
            <span className="text-[15px] font-bold text-ink">Prazo para a cliente enviar</span>
            <span className="text-[14px] text-ink-soft -mt-1">Só um aviso para ela: o app não cancela sozinho, quem decide é você.</span>
            <div className="grid grid-cols-4 gap-2">
              {DEPOSIT_DEADLINE_OPTIONS.map((h) => {
                const on = form.deadlineHours === h;
                return (
                  <button
                    key={h}
                    type="button"
                    data-value={h}
                    aria-pressed={on}
                    onClick={() => set('deadlineHours', h)}
                    className={`min-h-11 rounded-xl border text-[14px] font-semibold transition active:scale-95 ${
                      on ? 'bg-rose-600 border-rose-600 text-white' : 'bg-surface border-linen text-ink'
                    }`}
                  >
                    {hoursLabel(h)}
                  </button>
                );
              })}
            </div>
          </div>

          {!hasWhatsapp && (
            <p className="text-[14px] text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5">
              Cadastre seu WhatsApp em <strong>Meu negócio</strong> para a cliente conseguir mandar o comprovante.
            </p>
          )}
        </>
      )}

      {error && !error.field && <p className="text-[14px] text-rose-700">{error.message}</p>}

      <button
        type="button"
        data-action="save-deposit"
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
          'Salvar sinal'
        )}
      </button>
    </div>
  );
}
