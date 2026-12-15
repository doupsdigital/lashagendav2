"use client";

import React, { useEffect, useRef, useState } from "react";
import { CheckCircle, Link2 } from "lucide-react";
import { RevealTitle } from "./RevealTitle";

/** "Agora é a sua vez: seja a cliente." (2026-12-15, só em
 *  `/lash-nova`; antes "Ela escolhe, vê o preço e marca o horário", com dois
 *  pontos numerados — saíram: o simulador mostra o 1º, e o 2º, o link do
 *  agendamento, foi para a confirmação) — adaptado de `Booking.tsx` da versão experimental, com os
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

export function BookingDemo() {
  // Os dias saem da data de HOJE, então só são calculados no navegador: a
  // página é gerada no build, e calcular no servidor gravaria os dias do
  // dia do build no HTML (e o navegador acusaria a diferença). Até lá, 4
  // espaços vazios do mesmo tamanho seguram o lugar.
  const [days, setDays] = useState<Day[]>([]);
  const [service, setService] = useState(0);
  const [day, setDay] = useState(0);
  useEffect(() => {
    const next = nextDays();
    setDays(next);
    // Começa no sábado, se ele estiver entre os 4 dias (o da conversa).
    setDay(Math.max(0, next.findIndex((d) => d.weekday === 6)));
  }, []);
  const [time, setTime] = useState<string | null>(null);
  const [booked, setBooked] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (booked && !dialog.open) dialog.showModal();
    if (!booked && dialog.open) dialog.close();
  }, [booked]);

  const current = days[day];
  const free = current ? FREE[current.weekday] ?? [] : [];
  const chosen = SERVICES[service];

  return (
    <section className="lpv2-booking" id="agendamento">
      <div className="lp-container lpv2-booking-grid">
        <div className="lpv2-booking-head">
          <RevealTitle
            className="lpv2-booking-title"
            parts={[
              { text: "Agora é a sua vez:", br: true },
              { text: "seja a cliente.", hl: "color" },
            ]}
          />
          <p>Escolha um serviço, um dia e um horário livre.</p>
        </div>

        <div className="lpv2-demo">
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
            {days.length === 0 &&
              [0, 1, 2, 3].map((n) => (
                <label key={n} aria-hidden="true">
                  <input type="radio" name="lpv2-day" disabled />
                  <span>
                    &nbsp;<b>&nbsp;</b>
                  </span>
                </label>
              ))}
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
              ? `Agendar ${current?.short ?? ""}, ${time}`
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
                {current?.long} às {time}
              </dd>
            </div>
            <div>
              <dt>Investimento</dt>
              <dd>R$ {chosen.price}</dd>
            </div>
          </dl>
          {/* O "link do agendamento" (antes um ponto numerado da seção):
              aparece aqui, onde a cliente vê acontecer. */}
          <p className="lpv2-booked-link">
            <Link2 aria-hidden="true" />
            <span>
              Você recebeu o link do agendamento: dá para ver o horário,
              salvar na agenda do celular e cancelar, se precisar.
            </span>
          </p>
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
