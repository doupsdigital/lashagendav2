'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { createPortal } from 'react-dom';
import {
  BarChart3,
  CalendarCheck,
  ChevronRight,
  Crown,
  CreditCard,
  ExternalLink,
  Home,
  LifeBuoy,
  Link2,
  Palette,
  ListChecks,
  Lock,
  Menu,
  Pencil,
  Settings,
  Sparkles,
  UserCircle,
  Users,
  X,
  PlayCircle,
} from 'lucide-react';
import { FOR_YOU_AVAILABLE } from '@/lib/for-you-products';

/** Menu lateral do app (parte 2 — "menu sanduíche", como no LashAgenda v1).
 *  O layout do app (`app/[slug]/layout.tsx`) liga o menu com os dados do
 *  estúdio; o `PageTitleBar` mostra o botão ☰ só quando ele está ligado
 *  (prévia não tem menu, igual à barra de baixo). */

interface AppMenuInfo {
  slug: string;
  studioName: string;
  /** Tem o Pro agora (pago ou liberado à mão). */
  hasPro: boolean;
  /** Card "Meu plano" existe (assinatura Cakto, não liberação à mão). */
  showPlan: boolean;
}

const AppMenuContext = createContext<AppMenuInfo | null>(null);

export const AppMenuProvider: React.FC<{
  value: AppMenuInfo | null;
  children: React.ReactNode;
}> = ({ value, children }) => <AppMenuContext.Provider value={value}>{children}</AppMenuContext.Provider>;

interface Item {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  /** Abre em outra aba (catálogo público). */
  external?: boolean;
  /** Link com # para uma seção da Config: navegação completa, para a seção
   *  abrir sozinha (a Config lê o # só ao abrir a tela). */
  hardLink?: boolean;
  proLock?: boolean;
}

function buildGroups(info: AppMenuInfo): { title: string; items: Item[] }[] {
  const base = `/app/${info.slug}`;
  const plan: Item[] = info.showPlan
    ? [
        {
          label: 'Meu plano',
          href: `${base}/inicio#plano`,
          icon: CreditCard,
          hardLink: true,
        },
      ]
    : [];
  return [
    {
      title: 'Principais',
      items: [
        { label: 'Início', href: `${base}/inicio`, icon: Home },
        { label: 'Agenda', href: `${base}/agenda`, icon: CalendarCheck },
        { label: 'Clientes', href: `${base}/clientes`, icon: Users },
        { label: 'Editar catálogo', href: `${base}/catalogo`, icon: Pencil },
        { label: 'Configurações', href: `${base}/config`, icon: Settings },
      ],
    },
    {
      title: 'Seu negócio',
      items: [
        {
          label: 'Relatórios',
          href: `${base}/relatorios`,
          icon: BarChart3,
          proLock: !info.hasPro,
        },
        {
          label: 'Ver meu catálogo',
          href: `/c/${info.slug}`,
          icon: ExternalLink,
          external: true,
        },
        {
          label: 'Meu link e QR Code',
          href: `${base}/config#link`,
          icon: Link2,
          hardLink: true,
        },
        {
          // Tema do app (Luxury, etapa 3).
          label: 'Aparência do app',
          href: `${base}/config#aparencia`,
          icon: Palette,
          hardLink: true,
        },
        {
          label: 'Primeiros passos',
          href: `${base}/primeiros-passos`,
          icon: ListChecks,
        },
      ],
    },
    // Vitrine "Para você" (parte 2, seção 6): outros produtos da dona, só com algum no ar.
    ...(FOR_YOU_AVAILABLE.length
      ? [{ title: 'Mais para você', items: [{ label: 'Para você', href: `${base}/para-voce`, icon: Sparkles }] }]
      : []),
    ...(plan.length ? [{ title: 'Plano', items: plan }] : []),
    {
      title: 'Ajuda',
      items: [
        // Tutoriais animados (2026-12-21).
        { label: 'Tutoriais', href: `${base}/tutoriais`, icon: PlayCircle },
        {
          label: 'Suporte e dúvidas',
          href: `${base}/config#suporte`,
          icon: LifeBuoy,
          hardLink: true,
        },
        {
          label: 'Minha conta e sair',
          href: `${base}/config#conta`,
          icon: UserCircle,
          hardLink: true,
        },
      ],
    },
  ];
}

/** Botão ☰ do topo + a gaveta. Não renderiza nada sem o menu ligado. */
export const AppSideMenuButton: React.FC = () => {
  const info = useContext(AppMenuContext);
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // Fecha ao trocar de tela.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Esc fecha; a página de trás não rola com o menu aberto.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!info) return null;
  const groups = buildGroups(info);
  const proHref = `/app/${info.slug}/pro`;

  const renderItem = (item: Item) => {
    const active = !item.external && !item.href.includes('#') && pathname?.startsWith(item.href);
    const className = `flex items-center gap-3 h-11 px-3 rounded-xl text-[15px] font-semibold transition active:scale-[0.98] ${
      active ? 'bg-rose-50 text-rose-700' : 'text-ink hover:bg-cream'
    }`;
    const content = (
      <>
        <item.icon className={`w-5 h-5 shrink-0 ${active ? 'text-rose-600' : 'text-ink-soft'}`} />
        <span className="flex-1 min-w-0 truncate">{item.label}</span>
        {item.proLock && (
          <span className="flex items-center gap-1 rounded-full bg-rose-50 text-rose-600 px-2 py-0.5 text-[11px] font-bold uppercase">
            <Lock className="w-3 h-3" /> Pro
          </span>
        )}
      </>
    );
    if (item.external) {
      return (
        <a key={item.label} href={item.href} target="_blank" rel="noopener noreferrer" className={className} onClick={() => setOpen(false)}>
          {content}
        </a>
      );
    }
    if (item.hardLink) {
      return (
        <a key={item.label} href={item.href} className={className}>
          {content}
        </a>
      );
    }
    return (
      <Link key={item.label} href={item.href} className={className} onClick={() => setOpen(false)}>
        {content}
      </Link>
    );
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Abrir menu"
        className="absolute left-3 w-10 h-10 flex items-center justify-center text-ink-soft"
      >
        <Menu className="w-6 h-6" />
      </button>

      {/* No <body>: dentro do topo (sticky, z-20) a barra de baixo ficaria por cima. */}
      {open &&
        createPortal(
          <div className="print:hidden fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label="Menu">
            <button
              type="button"
              aria-label="Fechar menu"
              onClick={() => setOpen(false)}
              className="absolute inset-0 bg-black/40 side-menu-fade"
            />
            <nav className="absolute left-0 top-0 bottom-0 w-[82vw] max-w-[320px] bg-surface shadow-xl flex flex-col pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] side-menu-panel">
              <div className="flex items-center gap-3 px-5 h-[60px] border-b border-linen shrink-0">
                <p className="flex-1 min-w-0 font-serif-pro font-bold text-lg text-ink truncate">{info.studioName}</p>
                {info.hasPro && (
                  <span className="flex items-center gap-1 rounded-full bg-rose-600 text-white px-2 py-0.5 text-[11px] font-bold uppercase">
                    <Crown className="w-3 h-3" /> Pro
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Fechar menu"
                  className="w-9 h-9 -mr-2 flex items-center justify-center text-ink-soft"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-3 py-3 flex flex-col gap-4">
                {/* Destaque do Pro: chamada para quem não tem; atalho para quem tem. */}
                <Link
                  href={proHref}
                  onClick={() => setOpen(false)}
                  className={`flex items-center gap-3 rounded-2xl px-3.5 py-3 transition active:scale-[0.98] ${
                    info.hasPro
                      ? 'bg-cream border border-linen'
                      : 'bg-gradient-to-br from-rose-600 to-rose-700 text-white shadow-sm shadow-rose-600/20'
                  }`}
                >
                  <Crown className={`w-5 h-5 shrink-0 ${info.hasPro ? 'text-rose-600' : ''}`} />
                  <span className="flex-1 min-w-0">
                    <span className={`block text-[15px] font-bold leading-tight ${info.hasPro ? 'text-ink' : ''}`}>LashAgenda Pro</span>
                    <span className={`block text-[13px] mt-0.5 ${info.hasPro ? 'text-ink-soft' : 'text-white/80'}`}>
                      {info.hasPro ? 'Ativo · ver o que está incluso' : 'Ficha da cliente, relatórios e mais'}
                    </span>
                  </span>
                  <ChevronRight className={`w-4 h-4 shrink-0 ${info.hasPro ? 'text-ink-faint' : 'text-white/70'}`} />
                </Link>

                {groups.map((group) => (
                  <div key={group.title}>
                    <p className="px-3 pb-1 text-[12px] font-bold uppercase tracking-wider text-ink-faint">{group.title}</p>
                    <div className="flex flex-col">{group.items.map(renderItem)}</div>
                  </div>
                ))}
              </div>
            </nav>
          </div>,
          document.body,
        )}
    </>
  );
};
