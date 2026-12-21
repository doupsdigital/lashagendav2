'use client';

import React, { useEffect, useRef, type RefObject } from 'react';

/** Cena de uma dobra inteira (2026-12-15), adaptada de `Conversation.tsx`
 *  da versão experimental (sem GSAP).
 *
 *  `ChatScene` — "E chega de combinar horário no WhatsApp": sobre a foto do
 *  olho fechado, a conversa aparece balão a balão; pausa de leitura; na
 *  última tela a cena sobe e escurece por baixo da próxima seção.
 *
 *  A segunda cena ("A cliente agenda pelo seu link", mural de 9 fotos) saiu
 *  em 2026-12-21, a pedido da dona: depois da conversa vem direto o App
 *  (o simulador "Agora é a sua vez" também saiu no mesmo dia).
 *
 *  A cena fica presa na tela (`position: sticky`) e acompanha a rolagem
 *  nos dois sentidos. A linha do tempo está em "telas" (alturas da tela)
 *  roladas desde que a cena encostou no topo; a altura da seção
 *  (`landing-v2.css`, bloco 9) tem que bater com `CHAT_SCREENS` aqui. Sem JS
 *  ou com "reduzir movimento", vira uma dobra parada com tudo visível
 *  (o modo animado só existe com a media `scripting: enabled` +
 *  `prefers-reduced-motion: no-preference`, e o script confere a mesma). */

const MESSAGES = [
  { from: 'client', text: 'Oi! Tem horário pra manutenção sábado?' },
  { from: 'you', text: 'Tenho às 10h ou às 16h' },
  { from: 'client', text: 'Às 14h não dá? 🥺' },
  { from: 'you', text: 'Esse já foi… e domingo?' },
] as const;

/** Foto de fundo da conversa. */
const CENTER_PHOTO = 'volume-russo';

/** Altura da seção em telas — tem que bater com o CSS (bloco 9). A
 *  próxima seção começa a subir em `SCREENS − 2` (margem de −1 tela). */
const CHAT_SCREENS = 3.6;

const CHAT = { msgStart: 0.05, msgStagger: 0.25, msgDur: 0.2, drift: CHAT_SCREENS - 2 };

const MOTION_QUERY = '(scripting: enabled) and (prefers-reduced-motion: no-preference)';

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** Liga a cena à rolagem: `update(y)` recebe as telas roladas, no máximo uma
 *  vez por quadro, e só enquanto a cena está perto da tela. `onNear` roda
 *  quando ela chega perto (para mostrar o que é pesado). */
function useScrollScene(rootRef: RefObject<HTMLElement | null>, setup: (root: HTMLElement) => { update: (y: number) => void; onNear?: () => void }) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !window.matchMedia(MOTION_QUERY).matches || !CSS.supports('overflow-x', 'clip')) return;
    const { update, onNear } = setup(root);
    let frame = 0;
    const run = () => {
      frame = 0;
      update(-root.getBoundingClientRect().top / window.innerHeight);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(run);
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          onNear?.();
          window.addEventListener('scroll', onScroll, { passive: true });
          window.addEventListener('resize', onScroll);
          run();
        } else {
          window.removeEventListener('scroll', onScroll);
          window.removeEventListener('resize', onScroll);
        }
      },
      { rootMargin: '100% 0px' }
    );
    observer.observe(root);
    run();
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
    // `setup` é estável na prática (definido no corpo do componente, sem estado).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

/** Última tela: o conteúdo sobe um quarto e a sombra escurece. */
function drift(inner: HTMLElement, shade: HTMLElement, d: number) {
  inner.style.transform = d ? `translateY(${(-25 * d).toFixed(2)}%)` : '';
  shade.style.opacity = String(d);
}

export function ChatScene() {
  const rootRef = useRef<HTMLElement>(null);

  useScrollScene(rootRef, (root) => {
    const messages = Array.from(root.querySelectorAll<HTMLElement>('[data-message]'));
    const inner = root.querySelector<HTMLElement>('[data-inner]') as HTMLElement;
    const shade = root.querySelector<HTMLElement>('[data-shade]') as HTMLElement;
    return {
      update: (y) => {
        messages.forEach((m, i) => {
          const t = clamp((y - CHAT.msgStart - i * CHAT.msgStagger) / CHAT.msgDur);
          m.style.opacity = String(t);
          m.style.transform = `translateY(${(30 * (1 - t)).toFixed(1)}px) scale(${(0.94 + 0.06 * t).toFixed(3)})`;
        });
        drift(inner, shade, clamp(y - CHAT.drift));
      },
    };
  });

  return (
    <section ref={rootRef} className="lpv2-scene" data-part="chat" aria-labelledby="lpv2-chat-title">
      <div className="lpv2-scene-pin">
        <div data-inner className="lpv2-scene-inner">
          <div className="lpv2-scene-photo" aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/landing/mural/${CENTER_PHOTO}.webp`} alt="" loading="lazy" decoding="async" />
          </div>
          <div className="lpv2-scene-veil" aria-hidden="true" />

          <div className="lpv2-chat">
            <h2 id="lpv2-chat-title">
              E chega de combinar horário no <span className="lpv2-scene-hl">WhatsApp</span>.
            </h2>
            {MESSAGES.map((m) => (
              <p key={m.text} data-message data-from={m.from}>
                {m.text}
              </p>
            ))}
          </div>
        </div>
        <div data-shade className="lpv2-scene-shade" aria-hidden="true" />
      </div>
    </section>
  );
}

