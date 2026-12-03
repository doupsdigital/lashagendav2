'use client';

import { useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

type LockableOrientation = ScreenOrientation & {
  lock?: (orientation: 'portrait' | 'landscape' | 'any') => Promise<void>;
};

/** Celular deitado só na visão Mês da Agenda (melhoria M4 da F14).
 *
 *  O manifest do app deixou de travar em retrato (`orientation: 'any'`),
 *  porque o manifest vale para o app inteiro. Aqui o app volta a travar em
 *  retrato em todas as outras telas e solta a trava só no Mês.
 *
 *  `screen.orientation.lock` só funciona no app instalado (Android/Chrome).
 *  No navegador comum e no iPhone a chamada falha em silêncio: lá quem manda
 *  é a rotação do próprio celular. */
export function OrientationLock() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isMonthView = pathname.endsWith('/agenda') && searchParams.get('view') === 'mes';

  useEffect(() => {
    const orientation = (typeof screen !== 'undefined' ? screen.orientation : undefined) as LockableOrientation | undefined;
    if (!orientation?.lock) return;
    const installed = window.matchMedia('(display-mode: standalone)').matches;
    if (!installed) return;
    if (isMonthView) {
      orientation.unlock();
    } else {
      orientation.lock('portrait').catch(() => {});
    }
  }, [isMonthView]);

  return null;
}
