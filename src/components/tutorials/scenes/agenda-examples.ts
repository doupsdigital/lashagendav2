import { localDateTimeToUTC } from '@/lib/scheduling/availability';
import type { AgendaAppointment } from '@/lib/scheduling/agenda-service';
import type { BusinessHoursConfigRow } from '@/lib/scheduling/config-service';

/** Dados de exemplo das cenas da Agenda (2026-12-21). */

/** Todos os dias 9h–18h: o dia mostrado sempre tem expediente. */
export const ALL_DAYS: BusinessHoursConfigRow[] = [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
  weekday,
  start_time: '09:00:00',
  end_time: '18:00:00',
}));

export function todayInSaoPaulo(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
}

/** Amanhã: o exemplo nunca fica "já passou". */
export function tomorrowInSaoPaulo(): string {
  const d = new Date(`${todayInSaoPaulo()}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

export function exampleAppointment(
  id: string,
  dateStr: string,
  time: string,
  minutes: number,
  client: string,
  service: string,
  price: number,
  status: AgendaAppointment['status']
): AgendaAppointment {
  const start = localDateTimeToUTC(dateStr, time);
  return {
    id,
    service_title: service,
    items: [{ title: service, duration_minutes: minutes, price }],
    duration_minutes: minutes,
    price_snapshot: `R$ ${price}`,
    total_price: price,
    amount_received: null,
    client_id: `c-${id}`,
    client_name: client,
    client_whatsapp: '5511999999999',
    client_notes: null,
    notes: null,
    starts_at: start.toISOString(),
    ends_at: new Date(start.getTime() + minutes * 60000).toISOString(),
    status,
    origin: 'catalog',
    canceled_by: null,
    canceled_at: null,
    cancel_reason: null,
    manage_token: 'exemplo',
  };
}

/** Rótulos do cabeçalho rosa do dia ("Sexta-feira" / "2 de janeiro"). */
export function dayLabels(dateStr: string): { weekday: string; date: string } {
  const d = new Date(`${dateStr}T12:00:00Z`);
  const weekday = d.toLocaleDateString('pt-BR', { weekday: 'long', timeZone: 'America/Sao_Paulo' });
  return {
    weekday: weekday.charAt(0).toUpperCase() + weekday.slice(1),
    date: d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', timeZone: 'America/Sao_Paulo' }),
  };
}
