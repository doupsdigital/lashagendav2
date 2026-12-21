'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronLeft, Eye, Sparkles, Clock, Check, ShieldAlert, HeartPulse, Moon, ShieldCheck } from 'lucide-react';
import { CONSENT_TEXT, consentLabel } from '@/lib/clients/client-consent';
import { MAX_TECH_DAYS, TECH_SECTIONS, type TechnicalSheet } from '@/lib/clients/client-technical';
import { HEALTH_SECTIONS, type HealthSheet } from '@/lib/clients/client-health';

interface ClientSheetFormProps {
  slug: string;
  clientId: string;
  clientName: string;
  technical: TechnicalSheet;
  health: HealthSheet;
  /** Autorização da cliente para a aba de saúde (F8.3); null se não há. */
  consentAt: string | null;
  /** Última vez que a ficha foi salva (ISO), se já foi. */
  updatedAt: string | null;
}

/** Campo de qualquer uma das abas (a forma das duas bibliotecas é a mesma). */
type SheetField =
  | { kind: 'choice'; key: string; label: string; options: { value: string; label: string }[] }
  | { kind: 'yesno'; key: string; label: string; onlyIf?: string }
  | { kind: 'days'; key: string; label: string; placeholder: string }
  | { kind: 'text'; key: string; label: string; placeholder: string; max: number; multiline?: boolean };

interface SheetSection {
  title: string;
  fields: SheetField[];
}

/** Valor no formulário: escolha, dias e textos como string, sim/não como
 *  boolean. Vazio = `undefined`. */
export type FormValue = string | boolean | undefined;
export type FormState = Record<string, FormValue>;

export type SheetTabKey = 'technical' | 'health';
type Tab = SheetTabKey;

export const TECH_ICONS = [Eye, Sparkles, Clock];
export const HEALTH_ICONS = [Moon, HeartPulse, ShieldAlert];

export function toForm(sheet: Record<string, string | number | boolean>): FormState {
  const state: FormState = {};
  for (const [k, v] of Object.entries(sheet)) state[k] = typeof v === 'number' ? String(v) : v;
  return state;
}

function toPayload(state: FormState, sections: SheetSection[]): Record<string, string | boolean> {
  const out: Record<string, string | boolean> = {};
  for (const field of sections.flatMap((s) => s.fields)) {
    const v = state[field.key];
    if (v === undefined || v === '') continue;
    // Pergunta dependente com a pergunta-mãe sem "Sim": não vai.
    if (field.kind === 'yesno' && field.onlyIf && state[field.onlyIf] !== true) continue;
    out[field.key] = typeof v === 'string' ? v.trim() : v;
  }
  return out;
}

const chipBase = 'min-h-11 rounded-full border px-4 py-2 text-[15px] font-semibold transition active:scale-95 text-left';
const chipOn = 'bg-rose-600 border-rose-600 text-white';
const chipOff = 'bg-surface border-linen text-ink';

/** Ficha da cliente: abas "Ficha técnica" (F8.1) e "Saúde e cuidados"
 *  (F8.2). Cada aba salva sozinha; trocar de aba não perde o que foi
 *  preenchido na outra. Nada daqui vai para a URL (a aba é só estado). */
export function ClientSheetForm({ slug, clientId, clientName, technical, health, consentAt, updatedAt }: ClientSheetFormProps) {
  const [tab, setTab] = useState<Tab>('technical');
  const [consent, setConsent] = useState<string | null>(consentAt);
  // Depois de retirar a autorização as respostas foram apagadas no banco:
  // não reaproveita as antigas se ela autorizar de novo.
  const [healthInitial, setHealthInitial] = useState<HealthSheet>(health);

  return (
    <ClientSheetLayout
      slug={slug}
      clientId={clientId}
      clientName={clientName}
      updatedAt={updatedAt}
      tab={tab}
      onTabChange={setTab}
      technical={<SheetTab slug={slug} clientId={clientId} tab="technical" sections={TECH_SECTIONS} icons={TECH_ICONS} initial={technical} />}
      health={
        <>
          <ConsentBlock
            slug={slug}
            clientId={clientId}
            consentAt={consent}
            onChange={(next) => {
              setConsent(next);
              if (!next) setHealthInitial({});
            }}
          />
          {consent && (
            <SheetTab key={consent} slug={slug} clientId={clientId} tab="health" sections={HEALTH_SECTIONS} icons={HEALTH_ICONS} initial={healthInitial} />
          )}
        </>
      }
    />
  );
}

/** Cabeçalho e abas da ficha, sem estado (2026-12-21): o `ClientSheetForm`
 *  controla; o tutorial "Ficha da cliente" usa esta mesma tela. */
export function ClientSheetLayout({
  slug,
  clientId,
  clientName,
  updatedAt,
  tab,
  onTabChange,
  technical,
  health,
}: {
  slug: string;
  clientId: string;
  clientName: string;
  updatedAt: string | null;
  tab: SheetTabKey;
  onTabChange: (tab: SheetTabKey) => void;
  technical: React.ReactNode;
  health: React.ReactNode;
}) {
  return (
    <>
      <Link href={`/app/${slug}/clientes/${clientId}`} className="self-start flex items-center gap-1 text-[15px] font-semibold text-ink-soft -ml-1">
        <ChevronLeft className="w-4 h-4" /> {clientName}
      </Link>

      <div>
        <h1 className="font-serif-pro font-bold text-2xl text-ink leading-tight">Ficha da cliente</h1>
        <p className="text-sm text-ink-soft">
          {updatedAt
            ? `Atualizada em ${new Date(updatedAt).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })}`
            : 'Ainda não preenchida. Toque nas opções para preencher.'}
        </p>
      </div>

      {/* Fora das gravações e cliques do analytics: dado pessoal (e sensível,
          na aba de saúde) da cliente. Vale também para as abas. */}
      <div className="ph-no-capture flex flex-col gap-4">
        <div role="tablist" className="grid grid-cols-2 gap-1 rounded-xl bg-linen p-1">
          {(
            [
              { id: 'technical', label: 'Ficha técnica' },
              { id: 'health', label: 'Saúde e cuidados' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              data-tab={t.id}
              onClick={() => onTabChange(t.id)}
              className={`h-10 rounded-lg text-[15px] font-bold transition ${tab === t.id ? 'bg-surface text-ink shadow-sm' : 'text-ink-soft'}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* As duas ficam montadas (só uma visível) para não perder o que não foi salvo. */}
        <div className={tab === 'technical' ? 'flex flex-col gap-4' : 'hidden'}>{technical}</div>
        <div className={tab === 'health' ? 'flex flex-col gap-4' : 'hidden'}>{health}</div>
      </div>
    </>
  );
}

/** Autorização da cliente para guardar os dados de saúde (F8.3). Sem ela a
 *  aba fica travada (o servidor também recusa gravar). Retirar apaga as
 *  respostas de saúde — confirmação na própria tela. */
function ConsentBlock({ slug, clientId, consentAt, onChange }: { slug: string; clientId: string; consentAt: string | null; onChange: (v: string | null) => void }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = async (give: boolean) => {
    setBusy(true);
    setError(null);
    try {
      const res = give
        ? await fetch(`/api/professional/clients/${clientId}/ficha/consent`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ slug }),
          })
        : await fetch(`/api/professional/clients/${clientId}/ficha/consent?slug=${encodeURIComponent(slug)}`, { method: 'DELETE' });
      const json = await res.json();
      if (json.success) {
        setConfirming(false);
        onChange(json.consent_at || null);
        router.refresh();
        return;
      }
      setError(json.message || 'Não foi possível salvar.');
    } catch {
      setError('Falha na conexão.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ConsentBlockView
      consentAt={consentAt}
      busy={busy}
      confirming={confirming}
      error={error}
      onGive={() => send(true)}
      onAskWithdraw={() => setConfirming(true)}
      onCancelWithdraw={() => setConfirming(false)}
      onWithdraw={() => send(false)}
    />
  );
}

/** A tela da autorização, sem estado (2026-12-21): usada pelo
 *  `ConsentBlock` e pelo tutorial "Ficha da cliente". */
export function ConsentBlockView({
  consentAt,
  busy,
  confirming,
  error,
  onGive,
  onAskWithdraw,
  onCancelWithdraw,
  onWithdraw,
}: {
  consentAt: string | null;
  busy: boolean;
  confirming: boolean;
  error: string | null;
  onGive: () => void;
  onAskWithdraw: () => void;
  onCancelWithdraw: () => void;
  onWithdraw: () => void;
}) {
  if (!consentAt) {
    return (
      <section className="rounded-2xl bg-surface border border-linen p-4 flex flex-col gap-3">
        <h2 className="font-serif-pro font-bold text-lg text-ink flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-rose-600" /> Autorização da cliente
        </h2>
        <p className="text-[15px] text-ink-soft">
          Estas informações são sensíveis. Antes de preencher, pergunte à cliente se ela autoriza guardar. Ao registrar, o app anota a data e a
          hora.
        </p>
        <p className="rounded-xl bg-cream px-4 py-3 text-[15px] text-ink">{CONSENT_TEXT}</p>
        {error && <p className="text-sm text-rose-600">{error}</p>}
        <button
          type="button"
          data-action="consent-give"
          onClick={onGive}
          disabled={busy}
          className="h-12 rounded-xl bg-rose-600 text-white text-[15px] font-bold flex items-center justify-center gap-2 disabled:opacity-60 active:scale-95 transition"
        >
          <ShieldCheck className="w-5 h-5" /> {busy ? 'Registrando...' : 'Ela autorizou — registrar'}
        </button>
      </section>
    );
  }

  return (
    <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex flex-col gap-2">
      <p className="text-[15px] text-emerald-900 flex items-center gap-2 font-semibold">
        <ShieldCheck className="w-5 h-5 shrink-0" /> {consentLabel(consentAt)}
      </p>
      {confirming ? (
        <>
          <p className="text-[15px] text-ink">Retirar a autorização apaga todas as respostas desta aba. A ficha técnica continua. Não dá para desfazer.</p>
          <div className="flex gap-2">
            <button type="button" onClick={onCancelWithdraw} disabled={busy} className="flex-1 h-11 rounded-xl bg-surface border border-linen text-ink-soft text-[15px] font-bold">
              Voltar
            </button>
            <button type="button" onClick={onWithdraw} disabled={busy} className="flex-1 h-11 rounded-xl bg-rose-600 text-white text-[15px] font-bold disabled:opacity-60">
              {busy ? 'Apagando...' : 'Retirar e apagar'}
            </button>
          </div>
        </>
      ) : (
        <button type="button" onClick={onAskWithdraw} className="self-start text-sm font-semibold text-ink-soft underline">
          Retirar autorização
        </button>
      )}
      {error && <p className="text-sm text-rose-600">{error}</p>}
    </div>
  );
}

/** Ficha bloqueada (sem o Pro, parte 2): só deixa RETIRAR a autorização de
 *  saúde que já existe — direito da cliente (LGPD), mesmo sem o Pro. Sem
 *  autorização registrada, não mostra nada. */
export function ConsentWithdrawOnly({ slug, clientId, consentAt }: { slug: string; clientId: string; consentAt: string | null }) {
  const [current, setCurrent] = useState(consentAt);
  if (!current) return null;
  return <ConsentBlock slug={slug} clientId={clientId} consentAt={current} onChange={setCurrent} />;
}

interface SheetTabProps {
  slug: string;
  clientId: string;
  tab: Tab;
  sections: SheetSection[];
  icons: React.ComponentType<{ className?: string }>[];
  initial: Record<string, string | number | boolean>;
}

function SheetTab({ slug, clientId, tab, sections, icons, initial }: SheetTabProps) {
  const router = useRouter();
  const [saved, setSaved] = useState<FormState>(() => toForm(initial));
  const [state, setState] = useState<FormState>(() => toForm(initial));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [justSaved, setJustSaved] = useState(false);

  const dirty = useMemo(
    () => JSON.stringify(toPayload(state, sections)) !== JSON.stringify(toPayload(saved, sections)),
    [state, saved, sections]
  );

  const set = (key: string, value: FormValue) => {
    setJustSaved(false);
    setError(null);
    setState((prev) => ({ ...prev, [key]: value }));
  };

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/professional/clients/${clientId}/ficha`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, [tab]: toPayload(state, sections) }),
      });
      const json = await res.json();
      if (json.success) {
        setSaved(state);
        setJustSaved(true);
        router.refresh();
        return;
      }
      setError(json.message || 'Não foi possível salvar.');
    } catch {
      setError('Falha na conexão.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SheetTabView
      tab={tab}
      sections={sections}
      icons={icons}
      state={state}
      saving={saving}
      dirty={dirty}
      justSaved={justSaved}
      error={error}
      onChange={set}
      onSave={save}
    />
  );
}

/** A tela de uma aba, sem estado nem gravação (2026-12-21): usada pelo
 *  `SheetTab` e pelo tutorial "Ficha da cliente". */
export function SheetTabView({
  tab,
  sections,
  icons,
  state,
  saving,
  dirty,
  justSaved,
  error,
  onChange,
  onSave,
}: {
  tab: SheetTabKey;
  sections: SheetSection[];
  icons: React.ComponentType<{ className?: string }>[];
  state: FormState;
  saving: boolean;
  dirty: boolean;
  justSaved: boolean;
  error: string | null;
  onChange: (key: string, value: FormValue) => void;
  onSave: () => void;
}) {
  return (
    <>
      {sections.map((section, i) => {
        const Icon = icons[i] || Sparkles;
        return (
          <section key={section.title} className="rounded-2xl bg-surface border border-linen p-4 flex flex-col gap-5">
            <h2 className="font-serif-pro font-bold text-lg text-ink flex items-center gap-2">
              <Icon className="w-5 h-5 text-rose-600" /> {section.title}
            </h2>
            {section.fields
              .filter((field) => !(field.kind === 'yesno' && field.onlyIf && state[field.onlyIf] !== true))
              .map((field) => (
                <FieldInput key={field.key} field={field} value={state[field.key]} onChange={(v) => onChange(field.key, v)} />
              ))}
          </section>
        );
      })}

      <div data-sticky-save className="sticky bottom-[calc(76px+env(safe-area-inset-bottom))] z-30 flex flex-col gap-2">
        {error && <p className="rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[15px] px-4 py-3">{error}</p>}
        <button
          type="button"
          data-action="save-sheet"
          onClick={onSave}
          disabled={saving || !dirty}
          className={`h-12 rounded-xl text-[15px] font-bold flex items-center justify-center gap-2 shadow-lg transition ${
            dirty ? 'bg-rose-600 text-white active:scale-95' : 'bg-surface border border-linen text-ink-soft'
          }`}
        >
          {saving ? (
            'Salvando...'
          ) : dirty ? (
            tab === 'technical' ? 'Salvar ficha técnica' : 'Salvar saúde e cuidados'
          ) : justSaved ? (
            <>
              <Check className="w-5 h-5 text-emerald-600" /> Salvo
            </>
          ) : (
            'Nenhuma alteração'
          )}
        </button>
      </div>
    </>
  );
}

function FieldInput({ field, value, onChange }: { field: SheetField; value: FormValue; onChange: (v: FormValue) => void }) {
  const label = <p className="text-sm font-semibold text-ink-soft">{field.label}</p>;

  if (field.kind === 'choice') {
    return (
      <div data-field={field.key} className="flex flex-col gap-2">
        {label}
        <div className="flex flex-wrap gap-2">
          {field.options.map((o) => {
            const on = value === o.value;
            return (
              <button key={o.value} type="button" data-value={o.value} aria-pressed={on} onClick={() => onChange(on ? undefined : o.value)} className={`${chipBase} ${on ? chipOn : chipOff}`}>
                {o.label}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (field.kind === 'yesno') {
    return (
      <div data-field={field.key} className={`flex flex-col gap-2 ${field.onlyIf ? 'pl-4 border-l-2 border-rose-100' : ''}`}>
        {label}
        <div className="flex gap-2">
          {[
            { v: true, l: 'Sim' },
            { v: false, l: 'Não' },
          ].map((o) => {
            const on = value === o.v;
            return (
              <button key={o.l} type="button" data-value={String(o.v)} aria-pressed={on} onClick={() => onChange(on ? undefined : o.v)} className={`${chipBase} min-w-20 text-center ${on ? chipOn : chipOff}`}>
                {o.l}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const inputClass =
    'rounded-xl border border-linen bg-cream px-4 text-[16px] text-ink placeholder:text-ink-faint focus:outline-none focus:border-rose-400';

  if (field.kind === 'days') {
    return (
      <label className="flex flex-col gap-2">
        {label}
        <div className="flex items-center gap-2">
          <input
            value={typeof value === 'string' ? value : ''}
            onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 3))}
            inputMode="numeric"
            placeholder={field.placeholder}
            autoComplete="off"
            className={`${inputClass} h-12 w-28`}
          />
          <span className="text-[15px] text-ink-soft">dias</span>
        </div>
        {typeof value === 'string' && value !== '' && (Number(value) < 1 || Number(value) > MAX_TECH_DAYS) && (
          <span className="text-sm text-rose-600">Entre 1 e {MAX_TECH_DAYS} dias.</span>
        )}
      </label>
    );
  }

  return (
    <label className="flex flex-col gap-2">
      {label}
      {field.multiline ? (
        <textarea
          value={typeof value === 'string' ? value : ''}
          onChange={(e) => onChange(e.target.value)}
          maxLength={field.max}
          rows={3}
          placeholder={field.placeholder}
          className={`${inputClass} py-3 resize-none`}
        />
      ) : (
        <input
          value={typeof value === 'string' ? value : ''}
          onChange={(e) => onChange(e.target.value)}
          maxLength={field.max}
          placeholder={field.placeholder}
          autoComplete="off"
          className={`${inputClass} h-12`}
        />
      )}
    </label>
  );
}
