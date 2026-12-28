'use client';

import React, { useEffect, useRef, useState } from 'react';
import { formatPhoneBR } from '@/lib/format';
import { TRIAL_DAYS } from '@/lib/trial-rules';
import { CAKTO_MENSAL_PRICE } from '@/lib/pricing';
import { clearPreview, firstName, trackFunnel, trackPixel, type FunnelPreview } from './funnel';

interface TrialModalProps {
  preview: FunnelPreview | null;
  open: boolean;
  onClose: () => void;
}

interface TrialError {
  message: string;
  field?: 'email' | 'whatsapp';
  /** E-mail ou WhatsApp que já testou: oferece entrar no app. */
  showLogin?: boolean;
}

/** Celular colado com +55 na frente: tira antes da máscara (que corta em 11). */
function maskPhone(value: string): string {
  const digits = value.replace(/\D/g, '');
  return formatPhoneBR(digits.length > 11 && digits.startsWith('55') ? digits.slice(2) : digits);
}

/** Começar o teste grátis (2026-12-23): e-mail e WhatsApp, e ela entra direto
 *  no app. Os campos ficam fora da gravação do PostHog e nunca vão ao pixel. */
export const TrialModal: React.FC<TrialModalProps> = ({ preview, open, onClose }) => {
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<TrialError | null>(null);
  const emailRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    emailRef.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open || !preview) return null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/preview/start-trial', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, whatsapp: phone }),
      });
      const json = await res.json().catch(() => null);
      if (!json?.success) {
        trackFunnel('trial_error', { code: json?.code || res.status });
        setError({
          message: json?.message || 'Não conseguimos começar seu teste agora. Tente de novo em instantes.',
          field: json?.field,
          showLogin: json?.code === 'already_used',
        });
        setBusy(false);
        return;
      }
      trackFunnel('trial_started');
      trackPixel('StartTrial', { content_name: 'Teste grátis LashAgenda', value: 0, currency: 'BRL' });
      clearPreview();
      // Um respiro para os eventos saírem antes de trocar de página.
      window.setTimeout(() => window.location.assign(json.redirectTo), 400);
    } catch {
      trackFunnel('trial_error', { code: 'network' });
      setError({ message: 'Sem conexão. Confira sua internet e tente de novo.' });
      setBusy(false);
    }
  }

  return (
    <div className="lp-trial-overlay" onClick={onClose}>
      <div className="lp-trial-card" role="dialog" aria-modal="true" aria-labelledby="lp-trial-title" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="lp-trial-close" onClick={onClose} aria-label="Fechar">
          ✕
        </button>
        <h2 id="lp-trial-title" className="lp-trial-title">
          {firstName(preview.name)}, teste grátis por {TRIAL_DAYS} dias
        </h2>
        <p className="lp-trial-sub">Seu catálogo fica no ar e suas clientes já podem agendar. Se gostar, continua por R$ {CAKTO_MENSAL_PRICE.toFixed(2).replace('.', ',')}/mês. Sem cartão, você só paga se decidir assinar.</p>
        <form onSubmit={submit} noValidate>
          <div className="ph-no-capture">
            <label className="lp-trial-field">
              <span>Seu e-mail</span>
              <input
                ref={emailRef}
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="voce@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={error?.field === 'email'}
                disabled={busy}
              />
            </label>
            <label className="lp-trial-field">
              <span>Seu WhatsApp</span>
              <input
                type="tel"
                inputMode="tel"
                autoComplete="tel-national"
                placeholder="(11) 99999-9999"
                value={phone}
                onChange={(e) => setPhone(maskPhone(e.target.value))}
                aria-invalid={error?.field === 'whatsapp'}
                disabled={busy}
              />
            </label>
          </div>
          {error && (
            <p className="lp-trial-error" role="alert">
              {error.message} {error.showLogin && <a href="/entrar">Entrar no meu app</a>}
            </p>
          )}
          <button type="submit" className="lp-btn lp-btn--primary lp-ss-btn-block" disabled={busy}>
            {busy ? 'Abrindo seu app…' : 'COMEÇAR MEU TESTE'}
          </button>
        </form>
        <p className="lp-trial-note">
          Usamos seu contato para mandar seu acesso e falar do seu teste.{' '}
          <a href="/privacidade" target="_blank" rel="noopener noreferrer">
            Privacidade
          </a>
        </p>
      </div>
    </div>
  );
};
