"use client";

import React, { useEffect, useRef, useState } from "react";
import { CheckCircle } from "lucide-react";

/** "Ela escolhe, vê o preço e marca o horário" (2026-12-15, só em
 *  `/lash-nova`) — adaptado de `Booking.tsx` da versão experimental, com os
 *  dois ajustes combinados:
 *  - sem a chave "Confirmar sozinho, sem você aprovar";
 *  - a confirmação aparece num modal no centro, animado, no molde do
 *    "Agendamento reservado!" do catálogo (`FakeBookingModal.tsx` +
 *    `scheduling-wizard.css`), com as fontes e cores da landing.
 *
 *  É só demonstração: nada é enviado nem gravado. Os dias são os próximos
 *  4 dias de atendimento a partir de hoje (sem domingo); o sábado tem livres
 *  às 10h e às 16h, como na conversa do WhatsApp lá em cima. */

const SERVICES = [
  { name: "Volume Brasileiro", price: 150 },
  { name: "Clássico Fio a Fio", price: 120 },
  { name: "Lash Lifting", price: 120 },
];
const TIMES = ["09:00", "10:00", "11:30", "14:00", "16:00", "17:30"];
/** Livres por dia da semana (0 = domingo, sem atendimento). */
const FREE: Record<number, string[]> = {
  1: ["09:00", "11:30", "14:00"],
  2: ["10:00", "14:00", "16:00", "17:30"],
  3: ["09:00", "16:00"],
  4: ["11:30", "14:00", "17:30"],
  5: ["11:30", "17:30"],
  6: ["10:00", "16:00"],
};
const TZ = "America/Sao_Paulo";

const POINTS = [
  {
    title: "A cliente vê só os horários livres",
    body: "E escolhe sozinha o serviço, o dia e a hora. Nada de “esse não dá”.",
  },
  {
    title: "Ela recebe o link do agendamento",
    body: "Para ver o horário, salvar na agenda do celular e cancelar sozinha, dentro do prazo que você escolher.",
  },
];

interface Day {
  key: string;
  weekday: number;
  short: string;
  number: string;
  long: string;
}

/** Próximos 4 dias de atendimento (sem domingo), no fuso de São Paulo. */
function nextDays(): Day[] {
  const days: Day[] = [];
  const base = new Date(
    `${new Date().toLocaleDateString("en-CA", { timeZone: TZ })}T12:00:00Z`,
  );
  for (let i = 1; days.length < 4; i += 1) {
    const d = new Date(base);
    d.setUTCDate(base.getUTCDate() + i);
    const weekday = d.getUTCDay();
    if (weekday === 0) continue;
    const long = d.toLocaleDateString("pt-BR", {
      weekday: "long",
      day: "2-digit",
      month: "long",
      timeZone: "UTC",
    });
    days.push({
      key: d.toISOString().slice(0, 10),
      weekday,
      short: d
        .toLocaleDateString("pt-BR", { weekday: "short", timeZone: "UTC" })
        .replace(".", ""),
      number: d.toLocaleDateString("pt-BR", {
        day: "2-digit",
        timeZone: "UTC",
      }),
      long: long.charAt(0).toUpperCase() + long.slice(1),
    });
  }
  return days;
}

/** Os pontos, numerados e ligados por uma linha que se desenha com a
 *  rolagem (o mesmo efeito do antigo "Simples assim"): cada número acende
 *  quando a linha chega nele, e o texto dele aparece. Só `transform` e
 *  `opacity`. Sem JS (ou com "reduzir movimento") fica tudo aceso: o
 *  atributo `data-motion`, posto pelo script, é a única coisa que apaga. */
function BookingPoints() {
  const listRef = useRef<HTMLOListElement>(null);
  const lineRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const list = listRef.current;
    const line = lineRef.current;
    if (
      !list ||
      !line ||
      !window.matchMedia("(prefers-reduced-motion: no-preference)").matches
    )
      return;
    const items = Array.from(list.querySelectorAll<HTMLElement>("li"));
    const nums = items.map(
      (li) => li.querySelector<HTMLElement>("[data-num]") as HTMLElement,
    );
    let stops: number[] = [];

    // A linha vai do centro do primeiro número ao centro do último
    // (medido em relação ao invólucro, que é onde a linha está).
    const measure = () => {
      const origin = (line.parentElement as HTMLElement).getBoundingClientRect()
        .top;
      const centers = nums.map((n) => {
        const r = n.getBoundingClientRect();
        return r.top + r.height / 2 - origin;
      });
      const top = centers[0];
      const bottom = centers[centers.length - 1];
      line.style.top = `${top}px`;
      line.style.height = `${bottom - top}px`;
      stops = centers.map((c) =>
        bottom === top ? 0 : (c - top) / (bottom - top),
      );
    };

    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = list.getBoundingClientRect();
      const vh = window.innerHeight;
      // Começa com o topo da lista a 80% da tela e termina com o fim a 60%.
      const start = vh * 0.8;
      const end = vh * 0.6;
      const p = Math.min(
        1,
        Math.max(0, (start - rect.top) / (start - end + rect.height)),
      );
      line.style.setProperty("--p", p.toFixed(4));
      items.forEach((li, i) =>
        li.toggleAttribute("data-on", p > 0 && p >= stops[i] - 0.001),
      );
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    list.setAttribute("data-motion", "");
    measure();
    update();
    const resize = new ResizeObserver(() => {
      measure();
      onScroll();
    });
    resize.observe(list);
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        window.addEventListener("scroll", onScroll, { passive: true });
        onScroll();
      } else {
        window.removeEventListener("scroll", onScroll);
      }
    });
    observer.observe(list);
    return () => {
      resize.disconnect();
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
      list.removeAttribute("data-motion");
    };
  }, []);

  return (
    <div className="lpv2-points-wrap">
      <span ref={lineRef} className="lpv2-points-line" aria-hidden="true" />
      <ol ref={listRef} className="lpv2-points">
        {POINTS.map((point, i) => (
          <li key={point.title}>
            <span data-num aria-hidden="true">
              {i + 1}
            </span>
            <div>
              <h3>{point.title}</h3>
              <p>{point.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function BookingDemo() {
  const [days] = useState(nextDays);
  const [service, setService] = useState(0);
  // Começa no sábado, se ele estiver entre os 4 dias (o da conversa).
  const [day, setDay] = useState(() =>
    Math.max(
      0,
      days.findIndex((d) => d.weekday === 6),
    ),
  );
  const [time, setTime] = useState<string | null>(null);
  const [booked, setBooked] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (booked && !dialog.open) dialog.showModal();
    if (!booked && dialog.open) dialog.close();
  }, [booked]);

  const free = FREE[days[day].weekday] ?? [];
  const chosen = SERVICES[service];

  return (
    <section className="lpv2-booking" id="agendamento">
      <div className="lp-container lpv2-booking-grid">
        <div>
          <h2 className="lp-section-title" data-reveal>
            Ela escolhe, vê o preço e{" "}
            <span className="lp-text-gradient">marca o horário</span>.
          </h2>
          <BookingPoints />
        </div>

        <div className="lpv2-demo">
          <h3>Teste como se fosse sua cliente</h3>
          <fieldset>
            <legend>Serviço</legend>
            {SERVICES.map((option, i) => (
              <label key={option.name} className="lpv2-demo-service">
                <input
                  type="radio"
                  name="lpv2-service"
                  checked={service === i}
                  onChange={() => setService(i)}
                />
                <span>
                  {option.name}
                  <b>R$ {option.price}</b>
                </span>
              </label>
            ))}
          </fieldset>
          <fieldset className="lpv2-demo-days">
            <legend>Dia</legend>
            {days.map((d, i) => (
              <label key={d.key}>
                <input
                  type="radio"
                  name="lpv2-day"
                  checked={day === i}
                  onChange={() => {
                    setDay(i);
                    setTime(null);
                  }}
                />
                <span>
                  {d.short}
                  <b>{d.number}</b>
                </span>
              </label>
            ))}
          </fieldset>
          <fieldset className="lpv2-demo-times">
            <legend>Horário</legend>
            {TIMES.map((slot) => (
              <label key={slot}>
                <input
                  type="radio"
                  name="lpv2-time"
                  disabled={!free.includes(slot)}
                  checked={time === slot}
                  onChange={() => setTime(slot)}
                />
                <span>{slot}</span>
              </label>
            ))}
          </fieldset>
          <button
            type="button"
            className="lp-btn lp-btn--primary lpv2-demo-cta"
            disabled={!time}
            onClick={() => setBooked(true)}
          >
            {time
              ? `Agendar ${days[day].short}, ${time}`
              : "Escolha um horário livre"}
          </button>
        </div>
      </div>

      {/* Mesmo conteúdo do "Agendamento reservado!" do catálogo. */}
      <dialog
        ref={dialogRef}
        className="lpv2-booked"
        aria-labelledby="lpv2-booked-title"
        onClose={() => setBooked(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) setBooked(false);
        }}
      >
        <div className="lpv2-booked-card">
          <div className="lpv2-booked-icon" aria-hidden="true">
            <CheckCircle />
          </div>
          <p id="lpv2-booked-title" className="lpv2-booked-title">
            Agendamento reservado!
          </p>
          <p className="lpv2-booked-sub">
            A profissional vai confirmar seu horário em breve.
          </p>
          <dl className="lpv2-booked-summary">
            <div>
              <dt>Procedimento</dt>
              <dd>{chosen.name}</dd>
            </div>
            <div>
              <dt>Quando</dt>
              <dd>
                {days[day].long} às {time}
              </dd>
            </div>
            <div>
              <dt>Investimento</dt>
              <dd>R$ {chosen.price}</dd>
            </div>
          </dl>
          <button
            type="button"
            className="lp-btn lp-btn--primary lpv2-booked-ok"
            onClick={() => setBooked(false)}
          >
            Ok, entendido
          </button>
        </div>
      </dialog>
    </section>
  );
}
