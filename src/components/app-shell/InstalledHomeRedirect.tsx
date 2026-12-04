'use client';

import { useEffect } from 'react';

/** A página de vendas aberta como app instalado (sem a barra do navegador)
 *  leva para `/entrar`, que leva ao app quando já há login.
 *
 *  Achado na F14 (P3): no iPhone, "Adicionar à Tela de Início" feito de dentro
 *  do app chegou a instalar com o início em `/` (o manifest da raiz), e o
 *  ícone abria a página de vendas. Com isso, qualquer instalação que caia em
 *  `/` vira o app. No navegador comum nada muda. */
export function InstalledHomeRedirect() {
  useEffect(() => {
    const installed =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (installed) window.location.replace('/entrar');
  }, []);

  return null;
}
