'use client';

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Copy, KeyRound, X } from 'lucide-react';
import { AccountSection } from '@/components/config/AccountSection';
import { isKnownInAppBrowser } from '@/lib/in-app-browser';
import { capture } from '@/lib/analytics';

/** Card "Crie sua senha" no topo do app (2026-12-29).
 *
 *  Quase todas as testadoras ativam o teste pelo navegador de dentro do
 *  Instagram e entram no app na hora, mas sem senha só voltam pelo link do
 *  e-mail — e parte desses e-mails não chega. A senha ficava no passo 4 dos
 *  "Primeiros passos" e só 3 de 15 chegavam lá. O card aparece em todas as
 *  telas enquanto não houver login vinculado; "Agora não" esconde por 1 dia.
 *
 *  No navegador do Instagram/Facebook também mostra o link fixo do app para
 *  copiar (fechou o Instagram, perdeu a aba). */
const SNOOZE_MS = 24 * 60 * 60 * 1000;
const snoozeKey = (slug: string) => `la_access_card_snooze:${slug}`;

export function AccessReminderCard({ slug, email, shortCode }: { slug: string; email: string; shortCode: string | null }) {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const [open, setOpen] = useState(false);
  const [inApp, setInApp] = useState(false);
  const [copied, setCopied] = useState(false);
  const [done, setDone] = useState(false);
  const [appLink, setAppLink] = useState<string | null>(null);

  useEffect(() => {
    setInApp(isKnownInAppBrowser());
    if (shortCode) setAppLink(`${window.location.origin}/a/${encodeURIComponent(shortCode)}`);
    const until = Number(window.localStorage.getItem(snoozeKey(slug)) || 0);
    setVisible(!(until > Date.now()));
  }, [slug, shortCode]);

  // Os "Primeiros passos" já têm o próprio passo de acesso.
  if (!visible || pathname?.includes('/primeiros-passos')) return null;

  const snooze = () => {
    window.localStorage.setItem(snoozeKey(slug), String(Date.now() + SNOOZE_MS));
    setVisible(false);
    capture('access_card_snooze', { in_app: inApp });
  };

  const copyLink = async () => {
    if (!appLink) return;
    try {
      await navigator.clipboard.writeText(appLink);
    } catch {
      window.prompt('Copie seu link:', appLink);
    }
    setCopied(true);
    capture('access_card_copy_link', { in_app: inApp });
    window.setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="print:hidden max-w-md mx-auto px-4 pt-3">
      <div data-access-card className="rounded-2xl border-2 border-rose-300 bg-surface p-4 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
            <KeyRound className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[15px] font-bold text-ink leading-tight">
              {done ? 'Pronto, senha criada!' : 'Crie sua senha para voltar depois'}
            </p>
            {!done && (
              <p className="text-[13px] text-ink-soft leading-snug mt-0.5">
                Leva 10 segundos. Sem ela, você só volta pelo link do e-mail.
              </p>
            )}
          </div>
          {!done && (
            <button type="button" onClick={snooze} aria-label="Agora não" className="p-1 -m-1 text-ink-faint shrink-0">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {!open && !done && (
          <div className="flex gap-2 mt-3">
            <button
              type="button"
              onClick={() => {
                setOpen(true);
                capture('access_card_open', { in_app: inApp });
              }}
              className="flex-1 h-11 rounded-xl bg-rose-600 text-white text-[15px] font-bold"
            >
              Criar senha
            </button>
            <button type="button" onClick={snooze} className="h-11 px-4 rounded-xl bg-surface border border-linen text-ink-soft text-[14px] font-bold">
              Agora não
            </button>
          </div>
        )}

        {(open || done) && (
          <div className="mt-3">
            <AccountSection
              slug={slug}
              hasAccount={false}
              inOnboarding
              compact
              initialEmail={email}
              onDone={() => {
                setDone(true);
                capture('access_card_created', { in_app: inApp });
              }}
            />
            {done && (
              <button
                type="button"
                onClick={() => setVisible(false)}
                className="w-full h-11 mt-3 rounded-xl bg-surface border border-linen text-ink text-[14px] font-bold"
              >
                Fechar
              </button>
            )}
          </div>
        )}

        {inApp && appLink && !done && (
          <div className="mt-3 rounded-xl bg-rose-50 border border-rose-200 p-3">
            <p className="text-[13px] text-rose-900 leading-snug">
              Você está no navegador do Instagram. Se fechar, pode não achar o app de novo. Guarde seu link:
            </p>
            <button
              type="button"
              onClick={copyLink}
              className="w-full h-10 mt-2 rounded-lg bg-white border border-rose-200 text-rose-700 text-[14px] font-bold flex items-center justify-center gap-2"
            >
              <Copy className="w-4 h-4" aria-hidden="true" />
              {copied ? 'Link copiado!' : 'Copiar link do meu app'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
