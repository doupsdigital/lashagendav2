import { supabaseAdmin } from '../supabase-admin';
import { normalizeWhatsappBR } from '../format';
import { bookingTotalLabel, priceToLabel, toNumberOrNull } from '../service-format';
import { localDateTimeToUTC } from './availability';
import {
  ACTIVITY_LIMIT,
  ACTIVITY_WINDOW_HOURS,
  classifyActivity,
  type ActivityKind,
  type ActivitySourceRow,
} from './client-activity';

/** Um serviço do agendamento, com nome/duração/preço do momento em que foi
 *  marcado (`appointment_items`). */
export interface AgendaAppointmentItem {
  title: string;
  duration_minutes: number;
  /** `null` = sob consulta. */
  price: number | null;
}

/** Formato que as telas da Agenda usam. Montado a partir de `appointments` +
 *  `clients` + `appointment_items` (F2.2; itens e cancelamento na F6.1). */
export interface AgendaAppointment {
  id: string;
  /** Serviços do agendamento, juntos ("Volume russo + Design"). */
  service_title: string;
  /** Cada serviço, na ordem em que são feitos. */
  items: AgendaAppointmentItem[];
  duration_minutes: number;
  /** Total formatado ("R$ 180", "R$ 180 + sob consulta") ou null (só sob consulta). */
  price_snapshot: string | null;
  /** Total em número (soma dos itens com preço) e valor recebido ao concluir (F6.5). */
  total_price: number | null;
  amount_received: number | null;
  /** Para o atalho "Ver cliente" (F7.5). */
  client_id: string;
  client_name: string;
  /** Com o 55 do país, pronto para `wa.me`. */
  client_whatsapp: string;
  client_notes: string | null;
  /** Anotação da profissional. */
  notes: string | null;
  starts_at: string;
  ends_at: string;
  status: 'pending' | 'confirmed' | 'canceled' | 'completed' | 'no_show';
  origin: 'catalog' | 'professional';
  /** Só nos cancelados: quem cancelou, quando e o motivo (se houver). */
  canceled_by: 'client' | 'professional' | null;
  canceled_at: string | null;
  cancel_reason: string | null;
  /** Código do link único da cliente (vai na mensagem de confirmação, F6.3). */
  manage_token: string;
  /** Sinal contra falta (Pro, parte 2 D): valor pedido (null = sem sinal) e quando ela confirmou. */
  deposit_amount?: number | null;
  deposit_paid_at?: string | null;
}

export interface ManualBookingService {
  id: string;
  title: string;
  /** Preço formatado ("R$ 180", "A partir de R$ 70", "Sob Consulta"). */
  price: string;
  price_value: number | null;
  price_from: boolean;
  duration_minutes: number;
  /** Opções do serviço (F6.4); vazio = sem opções. */
  variations: { id: string; name: string; duration_minutes: number; price: number | null }[];
}

/** Cliente do estúdio na busca do agendamento manual (F6.4). */
export interface StudioClientOption {
  id: string;
  name: string;
  /** Só dígitos, sem o 55 ("11999990000"); vazio se não tem. */
  whatsapp: string;
}

const AGENDA_SELECT =
  'id, client_id, starts_at, ends_at, status, origin, total_price, amount_received, client_notes, notes, canceled_by, canceled_at, cancel_reason, manage_token, deposit_amount, deposit_paid_at, ' +
  'clients(name, whatsapp), appointment_items(title, duration_minutes, price, position)';

interface AgendaRow {
  id: string;
  client_id: string;
  starts_at: string;
  ends_at: string;
  status: AgendaAppointment['status'];
  origin: AgendaAppointment['origin'];
  total_price: number | string | null;
  amount_received: number | string | null;
  client_notes: string | null;
  notes: string | null;
  canceled_by: AgendaAppointment['canceled_by'];
  canceled_at: string | null;
  cancel_reason: string | null;
  manage_token: string;
  deposit_amount: number | string | null;
  deposit_paid_at: string | null;
  clients: { name: string; whatsapp: string | null } | null;
  appointment_items: { title: string; duration_minutes: number; price: number | string | null; position: number }[] | null;
}

function toAgendaAppointment(row: AgendaRow): AgendaAppointment {
  const items: AgendaAppointmentItem[] = [...(row.appointment_items || [])]
    .sort((a, b) => a.position - b.position)
    .map((i) => ({ title: i.title, duration_minutes: i.duration_minutes, price: toNumberOrNull(i.price) }));
  const durationMinutes = Math.round((new Date(row.ends_at).getTime() - new Date(row.starts_at).getTime()) / 60000);
  const hasPrice = items.length > 0 ? items.some((i) => i.price !== null) : row.total_price !== null;
  return {
    id: row.id,
    service_title: items.map((i) => i.title).join(' + ') || 'Atendimento',
    items,
    duration_minutes: durationMinutes,
    price_snapshot: !hasPrice
      ? null
      : items.length > 0
        ? bookingTotalLabel(items)
        : bookingTotalLabel([{ price: toNumberOrNull(row.total_price) }]),
    total_price: toNumberOrNull(row.total_price),
    amount_received: toNumberOrNull(row.amount_received),
    client_id: row.client_id,
    client_name: row.clients?.name || 'Cliente',
    client_whatsapp: normalizeWhatsappBR(row.clients?.whatsapp),
    client_notes: row.client_notes,
    notes: row.notes,
    starts_at: row.starts_at,
    ends_at: row.ends_at,
    status: row.status,
    origin: row.origin,
    canceled_by: row.canceled_by,
    canceled_at: row.canceled_at,
    cancel_reason: row.cancel_reason,
    manage_token: row.manage_token,
    deposit_amount: toNumberOrNull(row.deposit_amount),
    deposit_paid_at: row.deposit_paid_at ?? null,
  };
}

/** Agendamentos entre `startDateStr` (inclusive) e `endDateStrExclusive`
 *  (exclusive), fuso America/Sao_Paulo, ordenados por horário. Nunca inclui
 *  registros de histórico (`record`, que não ocupam horário). Cancelados só
 *  com `includeCanceled` (a visão do dia lista à parte, F6.1). */
export async function getAppointmentsForRange(
  studioId: string,
  startDateStr: string,
  endDateStrExclusive: string,
  options: { includeCanceled?: boolean } = {}
): Promise<AgendaAppointment[]> {
  const rangeStart = localDateTimeToUTC(startDateStr, '00:00:00');
  const rangeEnd = localDateTimeToUTC(endDateStrExclusive, '00:00:00');

  let query = supabaseAdmin
    .from('appointments')
    .select(AGENDA_SELECT)
    .eq('studio_id', studioId)
    .neq('origin', 'record');
  if (!options.includeCanceled) query = query.neq('status', 'canceled');
  const { data, error } = await query
    .gte('starts_at', rangeStart.toISOString())
    .lt('starts_at', rangeEnd.toISOString())
    .order('starts_at', { ascending: true });

  if (error) console.error('[agenda-service] getAppointmentsForRange:', error);
  return ((data as unknown as AgendaRow[]) || []).map(toAgendaAppointment);
}

/** Agendamentos de um único dia — atalho sobre `getAppointmentsForRange`. */
export async function getAppointmentsForDay(
  studioId: string,
  dateStr: string,
  options: { includeCanceled?: boolean } = {}
): Promise<AgendaAppointment[]> {
  const dayStart = localDateTimeToUTC(dateStr, '00:00:00');
  const nextDay = new Date(dayStart.getTime() + 24 * 60 * 60000).toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
  return getAppointmentsForRange(studioId, dateStr, nextDay, options);
}

/** Fila de agendamentos aguardando confirmação — sem filtro de data. */
export async function getPendingAppointments(studioId: string, limit = 50): Promise<AgendaAppointment[]> {
  const { data, error } = await supabaseAdmin
    .from('appointments')
    .select(AGENDA_SELECT)
    .eq('studio_id', studioId)
    .eq('status', 'pending')
    .order('starts_at', { ascending: true })
    .limit(limit);

  if (error) console.error('[agenda-service] getPendingAppointments:', error);
  return ((data as unknown as AgendaRow[]) || []).map(toAgendaAppointment);
}

export interface ClientActivity {
  id: string;
  kind: ActivityKind;
  /** Quando a cliente agendou/cancelou (ISO). */
  at: string;
  status: AgendaAppointment['status'];
  starts_at: string;
  client_name: string;
  service_title: string;
}

/** Novidades do Início (F5.6): agendamentos feitos pelas clientes no
 *  catálogo e cancelamentos pelo link único, das últimas
 *  `ACTIVITY_WINDOW_HOURS`, mais recentes primeiro. */
export async function getRecentClientActivity(studioId: string, now: Date = new Date()): Promise<ClientActivity[]> {
  const since = new Date(now.getTime() - ACTIVITY_WINDOW_HOURS * 3600000);
  const sinceIso = since.toISOString();
  const { data, error } = await supabaseAdmin
    .from('appointments')
    .select('id, created_at, canceled_at, canceled_by, status, origin, starts_at, clients(name), appointment_items(title, position)')
    .eq('studio_id', studioId)
    .neq('origin', 'record')
    .or(`created_at.gte.${sinceIso},canceled_at.gte.${sinceIso}`)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) console.error('[agenda-service] getRecentClientActivity:', error);
  type Row = ActivitySourceRow & {
    id: string;
    starts_at: string;
    clients: { name: string } | null;
    appointment_items: { title: string; position: number }[] | null;
  };
  const list: ClientActivity[] = [];
  for (const row of (data as unknown as Row[]) || []) {
    const activity = classifyActivity(row, since);
    if (!activity) continue;
    const items = [...(row.appointment_items || [])].sort((a, b) => a.position - b.position);
    list.push({
      id: row.id,
      kind: activity.kind,
      at: activity.at.toISOString(),
      status: row.status,
      starts_at: row.starts_at,
      client_name: row.clients?.name || 'Cliente',
      service_title: items.map((i) => i.title).join(' + ') || 'Atendimento',
    });
  }
  return list.sort((a, b) => b.at.localeCompare(a.at)).slice(0, ACTIVITY_LIMIT);
}

/** Serviços que a profissional pode escolher num agendamento manual — todos
 *  os ativos, não só os `bookable` (ela marca o que quiser; a cliente final
 *  respeita `bookable`), com as opções (F6.4). */
export async function getManualBookingServices(studioId: string): Promise<ManualBookingService[]> {
  const { data, error } = await supabaseAdmin
    .from('services')
    .select('id, title, price, price_from, duration_minutes, service_variations(id, name, duration_minutes, price, position)')
    .eq('studio_id', studioId)
    .eq('active', true)
    .order('position', { ascending: true });

  if (error) console.error('[agenda-service] getManualBookingServices:', error);
  type Row = {
    id: string;
    title: string;
    price: number | string | null;
    price_from: boolean | null;
    duration_minutes: number;
    service_variations: { id: string; name: string; duration_minutes: number; price: number | string | null; position: number }[] | null;
  };
  return ((data as unknown as Row[]) || []).map((s) => ({
    id: s.id,
    title: s.title,
    price: priceToLabel(s.price, Boolean(s.price_from)),
    price_value: toNumberOrNull(s.price),
    price_from: Boolean(s.price_from),
    duration_minutes: s.duration_minutes,
    variations: [...(s.service_variations || [])]
      .sort((a, b) => a.position - b.position)
      .map((v) => ({ id: v.id, name: v.name, duration_minutes: v.duration_minutes, price: toNumberOrNull(v.price) })),
  }));
}

/** Busca por nome (parte do nome) ou WhatsApp (3+ dígitos) — no máximo 8.
 *  Sem texto: as clientes mais recentes. */
export async function searchStudioClients(studioId: string, query: string): Promise<StudioClientOption[]> {
  // Tira os curingas do `ilike` e o que o filtro do PostgREST interpreta.
  const text = query.replace(/[%_,()*\\]/g, ' ').replace(/\s+/g, ' ').trim();
  const digits = text.replace(/\D/g, '');
  let q = supabaseAdmin.from('clients').select('id, name, whatsapp_digits').eq('studio_id', studioId);
  if (digits.length >= 3 && digits.length === text.replace(/[\s()+-]/g, '').length) {
    q = q.ilike('whatsapp_digits', `%${digits.replace(/^55(?=\d{10,11}$)/, '')}%`).order('name');
  } else if (text) {
    q = q.ilike('name', `%${text}%`).order('name');
  } else {
    q = q.order('created_at', { ascending: false });
  }
  const { data, error } = await q.limit(8);
  if (error) console.error('[agenda-service] searchStudioClients:', error);
  return (data || []).map((c) => ({ id: c.id as string, name: c.name as string, whatsapp: (c.whatsapp_digits as string) || '' }));
}

/** Uma cliente do estúdio (agendamento manual com cliente existente). */
export async function getStudioClient(studioId: string, clientId: string): Promise<StudioClientOption | null> {
  if (!/^[0-9a-f-]{36}$/i.test(clientId)) return null;
  const { data } = await supabaseAdmin
    .from('clients')
    .select('id, name, whatsapp_digits')
    .eq('studio_id', studioId)
    .eq('id', clientId)
    .maybeSingle();
  return data ? { id: data.id as string, name: data.name as string, whatsapp: (data.whatsapp_digits as string) || '' } : null;
}
