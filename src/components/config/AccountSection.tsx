'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, KeyRound, LogOut } from 'lucide-react';
import { supabaseBrowser } from '@/lib/supabase-browser';
import { GoogleIcon } from '@/components/auth/GoogleIcon';
import { PasswordInput } from '@/components/auth/PasswordInput';
import { PASSWORD_MIN, passwordProblem } from '@/lib/auth/access-rules';

interface AccountSectionProps {
  slug: string;
  /** Presente quando a profissional já vinculou um login (Supabase Auth) —
   *  a partir daí ela pode entrar direto por `/entrar`, sem link mágico. */
  hasAccount: boolean;
  /** E-mail do login vinculado (F10.4), quando há. */
  accountEmail?: string | null;
  /** Usado dentro de "Primeiros passos" (funil `/lash`, 2026-11-18): o login
   *  com Google volta pra essa tela, sem o botão "Sair desse dispositivo", e avisa o pai
   *  quando o acesso fica pronto. */
  inOnboarding?: boolean;
  onDone?: () => void;
  /** E-mail já preenchido (o do teste/compra), para ela só digitar a senha. */
  initialEmail?: string;
  /** Esconde o "Usar minha conta Google" (o Google bloqueia login dentro do
   *  navegador do Instagram/Facebook) e o título do bloco (quem usa já tem o
   *  seu). Usado pelo card de acesso no topo do app (2026-12-29). */
  compact?: boolean;
}

export const AccountSection: React.FC<AccountSectionProps> = ({ slug, hasAccount, accountEmail = null, inOnboarding = false, onDone, initialEmail = '', compact = false }) => {
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState<'password' | 'google' | null>(null);
  const [error, setError] = useState('');
  const [done, setDone] = useState(hasAccount);
  const [linkedEmail, setLinkedEmail] = useState<string | null>(accountEmail);
  const [justLinkedGoogle, setJustLinkedGoogle] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  // Sem acesso criado, sair deixa ela dependendo do link mágico: pede confirmação (F10.4).
  const [confirmLogout, setConfirmLogout] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      // A notificação deste aparelho sai junto (F12.3).
      let endpoint = '';
      try {
        const registration = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : undefined;
        const subscription = await registration?.pushManager.getSubscription();
        if (subscription) {
          endpoint = subscription.endpoint;
          await subscription.unsubscribe().catch(() => false);
        }
      } catch {
        // sem push neste navegador
      }
      await fetch('/api/professional/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ endpoint }),
      });
      await supabaseBrowser.auth.signOut().catch(() => {});
    } finally {
      // No app instalado, `/entrar` abre fora dele (F14): fica no app, que
      // sem sessão mostra o login ali mesmo. Página carregada do zero, para
      // o roteador não reaproveitar a tela de quando estava logada.
      const installed =
        window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
      window.location.replace(installed ? `/app/${slug}` : '/entrar');
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('vinculado') === 'google') {
      setJustLinkedGoogle(true);
      setDone(true);
      params.delete('vinculado');
      const query = params.toString();
      window.history.replaceState(null, '', window.location.pathname + (query ? `?${query}` : ''));
    }
  }, []);

  // F11.6: o servidor cria e vincula na hora, sem e-mail de confirmação
  // (ela já está dentro do app). E-mail que já tem conta só vincula com a
  // senha certa dessa conta.
  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const problem = passwordProblem(password);
    if (problem) return setError(problem);
    setLoading('password');
    try {
      const res = await fetch('/api/professional/create-access', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, email: email.trim(), password }),
      });
      const json = (await res.json()) as { success: boolean; email?: string; message?: string };
      if (!json.success) {
        setError(json.message || 'Não foi possível criar o acesso. Tente de novo.');
        return;
      }
      setLinkedEmail(json.email || email.trim().toLowerCase());
      setPassword('');
      setDone(true);
      onDone?.();
    } catch {
      setError('Falha na conexão. Tente de novo.');
    } finally {
      setLoading(null);
    }
  };

  const handleGoogleLink = async () => {
    setLoading('google');
    setError('');
    try {
      const redirectTo = `${window.location.origin}/entrar/callback?claim=1&slug=${slug}${inOnboarding ? '&volta=passos' : ''}`;
      // Esquece um login Google guardado de outra tentativa: a volta do Google
      // lê a sessão do navegador e reaproveitava a conta antiga (F14, P4).
      await supabaseBrowser.auth.signOut({ scope: 'local' }).catch(() => {});
      const { error: authError } = await supabaseBrowser.auth.signInWithOAuth({
        provider: 'google',
        // Sempre pergunta qual conta usar (quem tem mais de uma conta Google).
        options: { redirectTo, queryParams: { prompt: 'select_account' } },
      });
      if (authError) {
        setError('Não foi possível iniciar o vínculo com Google.');
        setLoading(null);
      }
    } catch {
      setError('Falha na conexão. Tente novamente.');
      setLoading(null);
    }
  };

  const logoutButton =
    !done && confirmLogout ? (
      <div className="mt-4 rounded-xl border-2 border-amber-300 bg-amber-50 p-4 flex flex-col gap-3">
        <p className="text-[14px] text-amber-900 leading-snug">
          Você ainda não criou um acesso com senha ou Google. Depois de sair, só entra de novo pelo seu link de acesso
          (aquele que chegou no e-mail da compra).
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setConfirmLogout(false)}
            className="flex-1 h-12 rounded-xl bg-surface border border-linen text-ink text-[15px] font-bold"
          >
            Ficar
          </button>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="flex-1 h-12 rounded-xl bg-rose-600 text-white text-[15px] font-bold disabled:opacity-50"
          >
            {loggingOut ? 'Saindo…' : 'Sair mesmo assim'}
          </button>
        </div>
      </div>
    ) : (
      <button
        type="button"
        onClick={() => (done ? handleLogout() : setConfirmLogout(true))}
        disabled={loggingOut}
        className="w-full h-12 mt-4 rounded-xl bg-surface border border-linen text-ink text-[15px] font-bold disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
      >
        <LogOut className="w-4 h-4" />
        {loggingOut ? 'Saindo…' : 'Sair desse dispositivo'}
      </button>
    );

  if (done) {
    return (
      <div>
        <div className="rounded-2xl bg-gradient-to-br from-rose-50 to-rose-100/60 border border-rose-200 p-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-rose-600/30">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <p className="text-[15px] font-bold text-rose-800 leading-tight">Acesso configurado</p>
              {/* Reescrito mais claro/informativo, e com o endereço virando
               *  link de verdade (bug real reportado, 2026-09-23 — antes
               *  era só texto, não dava pra tocar) — separa em duas frases
               *  curtas (o que mudou / como entrar) em vez de uma só longa. */}
              <p className="text-[14px] text-rose-800/70 leading-snug mt-0.5">
                {justLinkedGoogle && 'Conta Google vinculada com sucesso! '}
                Você não depende mais do link do e-mail da compra. De qualquer celular, é só entrar com seu e-mail e senha
                (ou Google) em{' '}
                <Link href="/entrar" className="font-semibold text-rose-800 underline underline-offset-2">
                  lashagenda.com/entrar
                </Link>
                .
              </p>
              {linkedEmail && (
                <p className="text-[14px] text-rose-800 mt-1.5">
                  Entra com: <strong className="break-all">{linkedEmail}</strong>
                </p>
              )}
            </div>
          </div>
        </div>
        {!inOnboarding && logoutButton}
      </div>
    );
  }

  return (
    <div>
      <div className={compact ? '' : 'rounded-2xl bg-gradient-to-br from-rose-50 to-cream border border-rose-200 p-5'}>
        {!compact && (
        <div className="text-center mb-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-2">
            <KeyRound className="w-6 h-6" />
          </div>
          <p className="text-[15px] font-bold text-ink">Crie seu acesso</p>
          <p className="text-[14px] text-ink-soft leading-snug mt-0.5">Pra entrar de qualquer celular, sem depender do e-mail da compra.</p>
        </div>
        )}

        <form onSubmit={handleCreateAccount} className="flex flex-col gap-3">
          <input
            type="email"
            required
            placeholder="Seu e-mail"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-12 rounded-xl bg-surface border border-linen px-3 text-[16px] text-ink placeholder:text-ink-faint"
          />
          <PasswordInput
            required
            minLength={PASSWORD_MIN}
            autoComplete="new-password"
            placeholder={`Crie uma senha (mínimo ${PASSWORD_MIN})`}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full h-12 rounded-xl bg-surface border border-linen pl-3 text-[16px] text-ink placeholder:text-ink-faint"
          />
          {error && <p className="text-[14px] text-rose-700">{error}</p>}
          <button
            type="submit"
            disabled={loading !== null}
            className="h-12 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[15px] font-bold disabled:opacity-50 transition-colors"
          >
            {loading === 'password' ? 'Criando…' : 'Criar acesso'}
          </button>
        </form>

        {!compact && (
        <>
        <div className="flex items-center gap-3 my-4">
          <div className="h-px bg-rose-200 flex-1" />
          <span className="text-[13px] text-ink-faint">ou</span>
          <div className="h-px bg-rose-200 flex-1" />
        </div>

        <button
          type="button"
          onClick={handleGoogleLink}
          disabled={loading !== null}
          className="w-full h-12 rounded-xl bg-surface border border-linen text-ink text-[15px] font-bold disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
        >
          {loading === 'google' ? (
            'Redirecionando…'
          ) : (
            <>
              <GoogleIcon className="w-4 h-4" />
              Usar minha conta Google
            </>
          )}
        </button>
        </>
        )}
      </div>
      {!inOnboarding && logoutButton}
    </div>
  );
};
