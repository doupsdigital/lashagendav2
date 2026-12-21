'use client';

import React, { useState } from 'react';
import { CheckCircle } from 'lucide-react';
import { ProcedureItem } from '@/types/catalog';
import { ProcedureImage } from '../ProcedureImage';
import { procedurePriceLabel } from '@/lib/service-format';
import '@/styles/scheduling-wizard.css';

interface BookedFake {
  time: string;
  dateLabel: string;
}

interface FakeBookingModalProps {
  service: ProcedureItem;
  /** Nome da profissional/studio, só pro placeholder de foto ausente/
   *  quebrada (mesma composição "STUDIO" + nome da capa). */
  professionalName?: string;
  onClose: () => void;
  /** Onboarding do Plano Agenda dentro do app (2026-09-24): quando definido,
   *  ao escolher um horário chama isso em vez de mostrar a tela de sucesso
   *  interna — quem chamou assume a confirmação (no caso, uma prévia da
   *  Agenda de verdade). Sem esse prop (showroom público, mockups das
   *  landing pages), comportamento idêntico a hoje. */
  onBooked?: (booked: BookedFake) => void;
  /** Só avisa que a tela "Agendamento reservado!" abriu (sem mudar nada no
   *  fluxo) — usado pela landing para contar quem concluiu o exemplo. */
  onSuccessShown?: (booked: BookedFake) => void;
}

/** Simulação 100% local do agendamento automático — usada no showroom
 *  (`/c/showcase/[niche]`, sem catálogo real por trás), no mockup de
 *  celular da home e no onboarding do Plano Agenda dentro do app (aqui com
 *  catálogo real, mas ainda sem gravar nada — só demonstração). Visual
 *  idêntico ao `BookingModal.tsx` de verdade (mesmas classes de
 *  scheduling-wizard.css), mas sem nenhuma chamada de rede: os horários são
 *  fixos/fictícios e, ao escolher um, pula direto pra tela de confirmação
 *  (sem pedir nome/WhatsApp — pedido explícito, 2026-09-24, é só pra
 *  mostrar a experiência, não coletar dado nenhum). Nunca grava em pedido
 *  real — ver `CatalogLayout.tsx`, prop `demoBookingOnly`. */
const FAKE_TIMES = ['09:00', '10:30', '12:00', '14:00', '15:30', '17:00'];
const DAYS_AHEAD = 6;

function toDateKey(d: Date): string {
  return d.toLocaleDateString('en-CA');
}

function buildNextDays(count: number): { key: string; weekday: string; day: string }[] {
  const days = [];
  const today = new Date();
  for (let i = 0; i < count; i += 1) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    days.push({
      key: toDateKey(d),
      weekday: d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', ''),
      day: d.toLocaleDateString('pt-BR', { day: '2-digit' }),
    });
  }
  return days;
}

function formatDateLabel(dateKey: string): string {
  const d = new Date(`${dateKey}T00:00:00`);
  const label = d.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export const FakeBookingModal: React.FC<FakeBookingModalProps> = ({ service, professionalName, onClose, onBooked, onSuccessShown }) => {
  const days = useState(() => buildNextDays(DAYS_AHEAD))[0];
  const [selectedDate, setSelectedDate] = useState<string>(days[0].key);
  const [booked, setBooked] = useState<BookedFake | null>(null);

  if (booked) {
    return (
      <div className="wizard-success" role="dialog" aria-modal="true" aria-label="Agendamento reservado">
        <div className="wizard-success__backdrop" onClick={onClose} />
        <div className="wizard-success__card">
          <button type="button" className="modal__fechar" aria-label="Fechar" onClick={onClose} style={{ position: 'absolute', top: 14, right: 14 }}>
            ✕
          </button>

          <div className="wizard-success__icon">
            <CheckCircle className="w-8 h-8" />
          </div>
          <p className="wizard-success__titulo">Agendamento reservado!</p>
          <p className="wizard-success__subtitulo">A profissional vai confirmar seu horário em breve.</p>

          <div className="wizard__resumo">
            <div className="wizard__resumo-linha">
              <span className="wizard__resumo-k">Procedimento</span>
              <span className="wizard__resumo-v">{service.title}</span>
            </div>
            <div className="wizard__resumo-linha">
              <span className="wizard__resumo-k">Quando</span>
              <span className="wizard__resumo-v">
                {booked.dateLabel} às {booked.time}
              </span>
            </div>
            <div className="wizard__resumo-linha">
              <span className="wizard__resumo-k">Investimento</span>
              <span className="wizard__resumo-v">{procedurePriceLabel(service)}</span>
            </div>
          </div>

          <div className="modal__acoes">
            <button type="button" className="modal__cta" onClick={onClose}>
              Ok, entendido
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="modal-detalhe" role="dialog" aria-modal="true" aria-label={`Agendar ${service.title}`}>
      <div className="modal-detalhe__backdrop" onClick={onClose} />
      <div className="modal-detalhe__sheet">
        <div className="modal__foto-wrap">
          <ProcedureImage src={service.image_url} alt={service.title} className="modal__foto" variant="detail" clientName={professionalName} />
          <div className="modal__scrim" />
          <button type="button" className="modal__fechar" aria-label="Fechar" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="modal__corpo">
          <span className="modal__cat">Agendamento</span>
          <h3 className="modal__titulo">{service.title}</h3>

          <span className="wizard__label">Escolha o dia</span>
          <div className="wizard__dias">
            {days.map((d) => (
              <button
                key={d.key}
                type="button"
                className={`wizard__dia-chip ${selectedDate === d.key ? 'is-ativo' : ''}`}
                onClick={() => setSelectedDate(d.key)}
              >
                <span>{d.weekday}</span>
                <strong>{d.day}</strong>
              </button>
            ))}
          </div>

          <span className="wizard__label">Horários disponíveis</span>
          <div className="wizard__slots">
            {FAKE_TIMES.map((time) => (
              <button
                key={time}
                type="button"
                className="wizard__slot"
                onClick={() => {
                  const info = { time, dateLabel: formatDateLabel(selectedDate) };
                  if (onBooked) {
                    onBooked(info);
                  } else {
                    setBooked(info);
                    onSuccessShown?.(info);
                  }
                }}
              >
                {time}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
