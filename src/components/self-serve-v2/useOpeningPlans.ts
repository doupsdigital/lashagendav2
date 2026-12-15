'use client';

import { useEffect, type RefObject } from 'react';

/** "Planos que se abrem" (2026-12-15, só em `/lash-nova`) — adaptado de
 *  `Offer.tsx` da versão experimental, que só animava no desktop.
 *
 *  `firstRef` é o cartão de cima/esquerda e `secondRef` o de baixo/direita
 *  (desde 2026-12-15: Mensal primeiro, Anual depois — pedido da dona).
 *
 *  - Lado a lado (desktop): os dois cartões começam sobrepostos no meio, o
 *    primeiro por cima e inclinado, e se afastam com a rolagem, como uma mão de
 *    cartas abrindo (mesmos valores da referência: 42% para dentro e 5°).
 *  - Empilhados (celular): o segundo começa escondido atrás do primeiro (sobe
 *    40%, um pouco menor e inclinado) e desliza para o lugar dele conforme a
 *    rolagem. Fica pronto quando ele chega a 70% da tela, antes de ela ler.
 *
 *  Acompanha a rolagem nos dois sentidos. Sem JS ou com "reduzir movimento",
 *  os cartões ficam no lugar (o script é quem desloca). */
export function useOpeningPlans(
  gridRef: RefObject<HTMLElement | null>,
  firstRef: RefObject<HTMLElement | null>,
  secondRef: RefObject<HTMLElement | null>
) {
  useEffect(() => {
    const grid = gridRef.current;
    const first = firstRef.current;
    const second = secondRef.current;
    if (!grid || !first || !second || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const easeOut = (p: number) => 1 - (1 - p) * (1 - p);
    const clamp = (p: number) => Math.min(1, Math.max(0, p));
    let frame = 0;

    const update = () => {
      frame = 0;
      const vh = window.innerHeight;
      const gridTop = grid.getBoundingClientRect().top;
      // `offsetTop` ignora o transform: é a posição "de verdade" no layout.
      const stacked = second.offsetTop > first.offsetTop + 10;
      if (stacked) {
        const secondTop = gridTop + second.offsetTop - first.offsetTop;
        const rest = 1 - easeOut(clamp((vh * 1.15 - secondTop) / (vh * 0.45)));
        first.style.transform = '';
        second.style.transform = rest
          ? `translateY(${(-40 * rest).toFixed(2)}%) scale(${(1 - 0.06 * rest).toFixed(4)}) rotate(${(2 * rest).toFixed(2)}deg)`
          : '';
      } else {
        // Do topo da grade a 90% da tela até ele chegar a 35% (como a referência).
        const rest = 1 - easeOut(clamp((vh * 0.9 - gridTop) / (vh * 0.55)));
        first.style.transform = rest ? `translateX(${(42 * rest).toFixed(2)}%) rotate(${(-5 * rest).toFixed(2)}deg)` : '';
        second.style.transform = rest ? `translateX(${(-42 * rest).toFixed(2)}%) rotate(${(5 * rest).toFixed(2)}deg)` : '';
      }
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          window.addEventListener('scroll', onScroll, { passive: true });
          window.addEventListener('resize', onScroll);
          update();
        } else {
          window.removeEventListener('scroll', onScroll);
          window.removeEventListener('resize', onScroll);
        }
      },
      { rootMargin: '50% 0px' }
    );
    observer.observe(grid);
    grid.setAttribute('data-motion', '');
    update();
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
      first.style.transform = '';
      second.style.transform = '';
    };
  }, [gridRef, firstRef, secondRef]);
}
