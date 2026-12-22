'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check } from 'lucide-react';
import { applyAppTheme, type AppTheme } from '@/lib/app-theme';

interface AppThemeSectionProps {
  slug: string;
  initialTheme: AppTheme;
}

/** Cores fixas da amostra de cada tema (inline de propósito: as classes do
 *  Tailwind mudam com o tema ativo, e a amostra precisa mostrar o tema dela
 *  mesmo quando o outro está ligado). */
const SWATCH: Record<AppTheme, { bg: string; card: string; accent: string; text: string; line: string }> = {
  rose: { bg: '#f3f5f8', card: '#ffffff', accent: '#b04e6c', text: '#2c1810', line: '#f3dae1' },
  luxury: { bg: '#0f0c0b', card: '#1a1512', accent: '#c9a389', text: '#f3efe9', line: '#3e3128' },
};

const OPTIONS: { value: AppTheme; label: string; hint: string }[] = [
  { value: 'rose', label: 'Rosé', hint: 'Claro e delicado' },
  { value: 'luxury', label: 'Luxury', hint: 'Escuro com dourado' },
];

/** Aparência do app (Luxury, etapa 3): muda só o app dela, o catálogo das
 *  clientes não muda. Otimista: troca na hora e desfaz se o servidor recusar. */
export const AppThemeSection: React.FC<AppThemeSectionProps> = ({ slug, initialTheme }) => {
  const router = useRouter();
  const [theme, setTheme] = useState<AppTheme>(initialTheme);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const choose = async (next: AppTheme) => {
    if (next === theme || saving) return;
    const prev = theme;
    setTheme(next);
    applyAppTheme(next);
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/professional/app-theme', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, theme: next }),
      });
      const json = await res.json();
      if (!json.success) {
        setTheme(prev);
        applyAppTheme(prev);
        setError(json.message || 'Não foi possível salvar. Tente de novo.');
        return;
      }
      // O layout do app relê o tema salvo (AppThemeSync).
      router.refresh();
    } catch {
      setTheme(prev);
      applyAppTheme(prev);
      setError('Falha na conexão. Tente de novo.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <p className="text-[15px] font-bold text-ink leading-snug">Escolha o visual do seu app</p>
        <p className="text-[14px] text-ink-soft leading-snug">
          Muda só o app que você usa. O catálogo das suas clientes continua igual.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {OPTIONS.map((opt) => {
          const s = SWATCH[opt.value];
          const active = theme === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => choose(opt.value)}
              disabled={saving}
              aria-pressed={active}
              className={`relative flex flex-col gap-2 rounded-xl border-2 p-2.5 text-left transition-colors disabled:opacity-70 ${
                active ? 'border-rose-600' : 'border-linen'
              }`}
            >
              {/* Mini tela do app nas cores do tema. */}
              <span className="block rounded-lg p-2" style={{ background: s.bg }}>
                <span className="block rounded-md p-2" style={{ background: s.card, border: `1px solid ${s.line}` }}>
                  <span className="block h-1.5 w-10 rounded-full" style={{ background: s.text, opacity: 0.85 }} />
                  <span className="mt-1.5 block h-1.5 w-14 rounded-full" style={{ background: s.text, opacity: 0.35 }} />
                  <span className="mt-2 block h-4 w-full rounded-md" style={{ background: s.accent }} />
                </span>
              </span>
              <span className="flex flex-col px-0.5">
                <span className="text-[15px] font-bold text-ink">{opt.label}</span>
                <span className="text-[13px] text-ink-soft">{opt.hint}</span>
              </span>
              {active && (
                <span className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-rose-600 text-white shadow-sm">
                  <Check className="h-4 w-4" strokeWidth={3} />
                </span>
              )}
            </button>
          );
        })}
      </div>

      {error && <p className="text-[14px] text-red-600">{error}</p>}
    </div>
  );
};
