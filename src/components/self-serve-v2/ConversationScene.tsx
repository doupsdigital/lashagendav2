'use client';

import React, { useEffect, useRef, type RefObject } from 'react';

/** Duas cenas de uma dobra inteira (2026-12-15, só em `/lash-nova`),
 *  adaptadas de `Conversation.tsx` da versão experimental (sem GSAP). Eram
 *  uma cena só; foram separadas para a galeria de técnicas ficar no meio:
 *
 *  `ChatScene` — "E chega de combinar horário no WhatsApp": sobre a foto do
 *  olho fechado, a conversa aparece balão a balão; pausa de leitura; na
 *  última tela a cena sobe e escurece por baixo da próxima seção.
 *
 *  `AnswerScene` — "A cliente agenda pelo seu link": começa no mesmo olho
 *  fechado, a câmera se afasta até mostrar o mural de 9 fotos, a resposta
 *  surge palavra por palavra; pausa; sobe e escurece do mesmo jeito.
 *
 *  As duas ficam presas na tela (`position: sticky`) e acompanham a rolagem
 *  nos dois sentidos. A linha do tempo está em "telas" (alturas da tela)
 *  roladas desde que a cena encostou no topo; a altura de cada seção
 *  (`landing-v2.css`, bloco 9) tem que bater com `SCREENS` aqui. Sem JS ou
 *  com "reduzir movimento", cada uma vira uma dobra parada com tudo visível
 *  (o modo animado só existe com a media `scripting: enabled` +
 *  `prefers-reduced-motion: no-preference`, e o script confere a mesma). */

const MESSAGES = [
  { from: 'client', text: 'Oi! Tem horário pra manutenção sábado?' },
  { from: 'you', text: 'Tenho às 10h ou às 16h' },
  { from: 'client', text: 'Às 14h não dá? 🥺' },
  { from: 'you', text: 'Esse já foi… e domingo?' },
] as const;

const ANSWER = 'A cliente agenda pelo seu link.';
const BODY = 'Sem um monte de mensagens, e sem você responder no meio do atendimento.';

/** Ordem da grade 3×3; a do meio (índice 4) é o olho fechado. */
const WALL = [
  'volume-hibrido',
  'mega-volume',
  'classico-fio-a-fio',
  'volume-brasileiro',
  'volume-russo',
  'volume-egipcio',
  'sobrancelha-henna',
  'olho',
  'lash-lifting',
];
const CENTER_PHOTO = WALL[4];

/** Altura de cada seção em telas — tem que bater com o CSS (bloco 9). A
 *  próxima seção começa a subir em `SCREENS − 2` (margem de −1 tela). */
const CHAT_SCREENS = 3.6;
const ANSWER_SCREENS = 4;

const CHAT = { msgStart: 0.05, msgStagger: 0.25, msgDur: 0.2, drift: CHAT_SCREENS - 2 };
const ANSWER_T = { zoomStart: 0.15, zoomDur: 1.15, answer: 0.3, wordsWindow: 0.8, drift: ANSWER_SCREENS - 2 };

const MOTION_QUERY = '(scripting: enabled) and (prefers-reduced-motion: no-preference)';

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => v * v * (3 - 2 * v);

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

/** `onCta`: o botão leva aos cartões de preço (pedido da dona, 2026-12-15). */
export function AnswerScene({ onCta }: { onCta: () => void }) {
  const rootRef = useRef<HTMLElement>(null);

  useScrollScene(rootRef, (root) => {
    const wall = root.querySelector<HTMLElement>('[data-wall]') as HTMLElement;
    const photos = Array.from(root.querySelectorAll<HTMLElement>('[data-photo]'));
    const answer = root.querySelector<HTMLElement>('[data-answer]') as HTMLElement;
    const words = Array.from(root.querySelectorAll<HTMLElement>('[data-fade]'));
    const inner = root.querySelector<HTMLElement>('[data-inner]') as HTMLElement;
    const shade = root.querySelector<HTMLElement>('[data-shade]') as HTMLElement;
    const step = ANSWER_T.wordsWindow / words.length;
    return {
      // O mural só aparece (e as fotos só são pedidas) quando a cena chega perto.
      onNear: () => {
        wall.style.visibility = 'visible';
      },
      update: (y) => {
        const z = smooth(clamp((y - ANSWER_T.zoomStart) / ANSWER_T.zoomDur));
        wall.style.transform = `scale(${(1 - 0.5 * z).toFixed(4)})`;
        const photoScale = `scale(${(1.25 - 0.25 * z).toFixed(4)})`;
        photos.forEach((p) => (p.style.transform = photoScale));

        answer.style.visibility = y >= ANSWER_T.answer ? 'visible' : 'hidden';
        words.forEach((w, j) => {
          w.style.opacity = String(clamp((y - ANSWER_T.answer - j * step) / (step * 3)));
        });

        drift(inner, shade, clamp(y - ANSWER_T.drift));
      },
    };
  });

  return (
    <section ref={rootRef} className="lpv2-scene" data-part="answer" aria-labelledby="lpv2-answer-title">
      <div className="lpv2-scene-pin">
        <div data-inner className="lpv2-scene-inner">
          <div data-wall className="lpv2-wall" aria-hidden="true">
            {WALL.map((name) => (
              <div key={name}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img data-photo src={`/landing/mural/${name}.webp`} alt="" loading="lazy" decoding="async" />
              </div>
            ))}
          </div>
          <div className="lpv2-scene-veil" aria-hidden="true" />

          <div data-answer className="lpv2-answer">
            <h2 id="lpv2-answer-title">
              {ANSWER.split(' ').map((word, i) => (
                <span key={i}>
                  <span data-fade>{word}</span>{' '}
                </span>
              ))}
            </h2>
            <p data-fade>{BODY}</p>
            <div data-fade>
              <button type="button" className="lp-btn lp-btn--primary lpv2-scene-cta" onClick={onCta}>
                Ver os planos
              </button>
            </div>
          </div>
        </div>
        <div data-shade className="lpv2-scene-shade" aria-hidden="true" />
      </div>
    </section>
  );
}
