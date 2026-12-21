'use client';

import React, { useState } from 'react';
import { Bell, Download } from 'lucide-react';
import { useInstallPrompt } from './InstallPromptProvider';
import { InstallHelpSheet, type InstallHelpPlatform } from './InstallHelpSheet';
import { usePushNotifications } from '@/hooks/usePushNotifications';
import { NotificationCenterSheet } from '@/components/push/NotificationCenterSheet';
import { AppSideMenuButton } from './AppSideMenu';

interface PageTitleBarProps {
  title: string;
  /** Elemento já renderizado (ex. `<Home className="..." />`), não a
   *  referência do componente — como `PageTitleBar` é Client Component
   *  (precisa do botão de instalar/sino), só dá pra receber JSX já
   *  resolvido do lado do servidor, não uma função/componente cru (React
   *  não deixa passar funções pela fronteira servidor→cliente). */
  icon: React.ReactNode;
  slug: string;
}

/** Barra branca do topo com título centralizado + ícone da seção à direita —
 *  mesmo padrão do cabeçalho mobile do LashAgenda. À esquerda, o botão ☰ do
 *  menu lateral (parte 2, `AppSideMenu.tsx`; some na prévia). Presente nas 3 abas
 *  Início/Agenda/Config pra manter consistência entre elas; a aba Catálogo
 *  não usa (tem seu próprio botão de voltar flutuante sobre o editor).
 *
 *  Também abriga o controle de instalação/notificações: antes de instalado,
 *  uma pílula "Instalar" (dispara o diálogo nativo do Chrome sob demanda,
 *  em vez do mini-banner automático dele); depois de instalado, vira um
 *  sino que abre a Central de notificações. */
export const PageTitleBar: React.FC<PageTitleBarProps> = ({ title, icon, slug }) => {
  const { canInstall, isInstalled, isIOS, isAndroid, inAppBrowser, promptInstall } = useInstallPrompt();
  const { permission, subscribed } = usePushNotifications(slug);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [helpPlatform, setHelpPlatform] = useState<InstallHelpPlatform | null>(null);
  // F12.2: o botão aparece sempre que dá para instalar de algum jeito — com o
  // diálogo do Chrome quando ele existe; senão, o passo a passo do aparelho
  // (iPhone, Android sem o diálogo, ou navegador de dentro de outro app).
  const showInstall = !isInstalled && (canInstall || isIOS || isAndroid);
  const onInstall = () => {
    if (inAppBrowser) setHelpPlatform('in-app');
    else if (canInstall) void promptInstall();
    else setHelpPlatform(isIOS ? 'ios' : 'android');
  };
  // Só chama atenção pro sino enquanto a notificação ainda não foi decidida
  // (nem ativada, nem recusada) — some assim que a profissional resolver.
  // Também quando a permissão continua concedida mas a inscrição sumiu (ex:
  // "Cancelar inscrição" da notificação do Chrome) — o sino volta a chamar.
  const needsActivation = permission === 'default' || (permission === 'granted' && subscribed === false);

  return (
    <>
      <header className="print:hidden sticky top-0 z-20 h-[60px] bg-surface border-b border-linen flex items-center justify-center relative shrink-0 px-4">
        <AppSideMenuButton />
        <h1 className="font-serif-pro font-semibold text-2xl text-ink leading-tight">{title}</h1>

        <div className="absolute right-4 flex items-center gap-3">
          {isInstalled ? (
            <button type="button" onClick={() => setNotificationsOpen(true)} aria-label="Central de notificações" className="relative text-rose-600">
              <Bell className={`w-5 h-5 ${needsActivation ? 'animate-pulse' : ''}`} />
              {needsActivation && (
                <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-rose-500" />
                </span>
              )}
            </button>
          ) : showInstall ? (
            <InstallButton onClick={onInstall} />
          ) : null}
          {icon}
        </div>
      </header>

      {notificationsOpen && <NotificationCenterSheet slug={slug} onClose={() => setNotificationsOpen(false)} />}
      {helpPlatform && <InstallHelpSheet platform={helpPlatform} onClose={() => setHelpPlatform(null)} />}
    </>
  );
};

/** A pílula "Instalar" do cabeçalho (2026-12-21): o tutorial dos avisos usa a
 *  mesma. */
export function InstallButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-install-button
      className="flex items-center gap-1.5 h-8 pl-2.5 pr-3 rounded-full bg-rose-50 text-rose-700 text-[13px] font-bold"
    >
      <Download className="w-3.5 h-3.5" />
      Instalar
    </button>
  );
}
