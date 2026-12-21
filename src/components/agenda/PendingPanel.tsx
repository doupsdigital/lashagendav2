'use client';

import React from 'react';
import type { AgendaAppointment } from '@/lib/scheduling/agenda-service';
import { AppointmentRow } from './AppointmentRow';

interface PendingPanelProps {
  appointments: AgendaAppointment[];
  open: boolean;
  onToggle: () => void;
  onApprove: (appointment: AgendaAppointment) => void;
  onReject: (appointment: AgendaAppointment) => void;
  /** Clientes que completaram o cartão fidelidade (🎁). */
  prizeClientIds: string[];
}

/** Painel "aguardando confirmação" da Agenda (saiu do `AgendaClient` em
 *  2026-12-21, sem mudar nada, para o tutorial "Aprovar um agendamento" usar
 *  o mesmo painel). */
export function PendingPanel({ appointments, open, onToggle, onApprove, onReject, prizeClientIds }: PendingPanelProps) {
  return (
    <div id="pendentes" className="bg-[#FFF8EC] border border-[#F3E6CE] rounded-[14px] overflow-hidden">
      <button
        type="button"
        data-action="pending-toggle"
        onClick={onToggle}
        className="w-full flex items-center gap-2.5 px-3.5 py-3 text-left"
      >
        <span className="w-2 h-2 rounded-full bg-[#D79A2B] shrink-0" />
        <span className="flex-1 text-sm text-[#6B5528]">
          {appointments.length === 0 ? 'Nenhum aguardando confirmação' : `${appointments.length} aguardando confirmação`}
        </span>
        <span className="text-sm font-semibold text-[#8A6410]">{open ? 'Ocultar' : 'Ver'}</span>
      </button>

      {open && (
        <div className="border-t border-[#F3E6CE] divide-y divide-linen bg-surface">
          {appointments.length > 0 ? (
            appointments.map((a) => (
              <AppointmentRow key={a.id} appointment={a} onApprove={onApprove} onReject={onReject} prize={prizeClientIds.includes(a.client_id)} />
            ))
          ) : (
            <p className="px-5 py-4 text-sm text-ink-faint">Nenhum agendamento aguardando confirmação no momento.</p>
          )}
        </div>
      )}
    </div>
  );
}
