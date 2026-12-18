import 'server-only';
import { supabaseAdmin } from '../supabase-admin';
import { normalizeWhatsappBR } from '../format';
import { toNumberOrNull } from '../service-format';
import { normalizeSlug } from '../studio-service';
import { clientCancelState, isValidManageToken, type ClientCancelState } from './client-appointment';
import { hasProAccess } from '../studio-access';
import { loyaltyActive, loyaltySettingsFromRow, type LoyaltyCard } from '../clients/loyalty';
import { getLoyaltyCards } from '../clients/loyalty-service';

/** O que o link único da cliente mostra (F5.4). Nunca expõe dados de outras
 *  clientes nem o WhatsApp da própria cliente — só o agendamento do token. */
export interface ClientAppointmentView {
  id: string;
  token: string;
  status: 'pending' | 'confirmed' | 'canceled' | 'completed' | 'no_show';
  startsAt: string;
  endsAt: string;
  clientFirstName: string;
  items: { title: string; durationMinutes: number; price: number | null }[];
  totalPrice: number | null;
  canceledBy: 'client' | 'professional' | null;
  /** Motivo que a profissional escreveu ao recusar/cancelar (F6.3). */
  cancelReason: string;
  cancel: ClientCancelState;
  cancellationNoticeHours: number;
  /** Sinal contra falta (Pro, parte 2 D); null = este agendamento não pede sinal. */
  deposit: { amount: number; paid: boolean; pixKey: string; deadlineHours: number } | null;
  /** Cartão fidelidade da cliente (Pro, parte 2 H); null = desligado. */
  loyalty: (LoyaltyCard & { reward: string }) | null;
  studio: {
    id: string;
    slug: string;
    name: string;
    ownerName: string;
    whatsapp: string;
    address: string;
    mapsUrl: string;
    themeVariant: 'rose' | 'luxury';
    postBookingMessage: string;
  };
}

interface Row {
  id: string;
  client_id: string;
  status: ClientAppointmentView['status'];
  starts_at: string;
  ends_at: string;
  total_price: number | string | null;
  canceled_by: 'client' | 'professional' | null;
  cancel_reason: string | null;
  manage_token: string;
  deposit_amount: number | string | null;
  deposit_paid_at: string | null;
  clients: { name: string } | null;
  appointment_items: { title: string; duration_minutes: number; price: number | string | null; position: number }[] | null;
  studios: {
    id: string;
    slug: string;
    studio_name: string | null;
    owner_name: string | null;
    whatsapp: string | null;
    address: string | null;
    maps_url: string | null;
    theme_variant: string | null;
    post_booking_message: string | null;
    cancellation_notice_hours: number;
    disabled: boolean;
    deposit_pix_key: string | null;
    deposit_deadline_hours: number | null;
    manual_pro: boolean | null;
    pro_until: string | null;
    loyalty_enabled: boolean | null;
    loyalty_goal: number | null;
    loyalty_reward: string | null;
    loyalty_service_ids: string[] | null;
    loyalty_started_at: string | null;
  } | null;
}

const SELECT =
  'id, client_id, status, starts_at, ends_at, total_price, canceled_by, cancel_reason, manage_token, deposit_amount, deposit_paid_at, clients(name), ' +
  'appointment_items(title, duration_minutes, price, position), ' +
  'studios(id, slug, studio_name, owner_name, whatsapp, address, maps_url, theme_variant, post_booking_message, cancellation_notice_hours, disabled, deposit_pix_key, deposit_deadline_hours, ' +
  'manual_pro, pro_until, loyalty_enabled, loyalty_goal, loyalty_reward, loyalty_service_ids, loyalty_started_at)';

/** Agendamento do link único. `null` se o token não existe, é de outro
 *  estúdio (slug não bate), é um registro de histórico ou o estúdio foi
 *  desativado. */
export async function getClientAppointment(slug: string, token: string, now: Date = new Date()): Promise<ClientAppointmentView | null> {
  if (!isValidManageToken(token)) return null;

  const { data, error } = await supabaseAdmin
    .from('appointments')
    .select(SELECT)
    .eq('manage_token', token)
    .neq('origin', 'record')
    .maybeSingle();

  if (error) console.error('[client-appointment] getClientAppointment:', error);
  const row = data as unknown as Row | null;
  const studio = row?.studios;
  if (!row || !studio || studio.disabled || studio.slug !== normalizeSlug(slug)) return null;

  const ownerName = studio.owner_name || studio.slug;
  // Cartão fidelidade (Pro, parte 2 H): a cliente vê o dela.
  const loyaltySettings = loyaltySettingsFromRow(studio);
  const loyaltyCard = loyaltyActive(loyaltySettings, hasProAccess({ manual_pro: Boolean(studio.manual_pro), pro_until: studio.pro_until }))
    ? (await getLoyaltyCards(studio.id, loyaltySettings, [row.client_id]))[row.client_id] || null
    : null;
  return {
    id: row.id,
    token: row.manage_token,
    status: row.status,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    clientFirstName: (row.clients?.name || '').trim().split(/\s+/)[0] || '',
    items: [...(row.appointment_items || [])]
      .sort((a, b) => a.position - b.position)
      .map((i) => ({ title: i.title, durationMinutes: i.duration_minutes, price: toNumberOrNull(i.price) })),
    totalPrice: toNumberOrNull(row.total_price),
    canceledBy: row.canceled_by,
    cancelReason: row.canceled_by === 'professional' ? (row.cancel_reason || '').trim() : '',
    cancel: clientCancelState(row.status, new Date(row.starts_at), studio.cancellation_notice_hours, now),
    cancellationNoticeHours: studio.cancellation_notice_hours,
    deposit:
      toNumberOrNull(row.deposit_amount) !== null
        ? {
            amount: toNumberOrNull(row.deposit_amount) as number,
            paid: Boolean(row.deposit_paid_at),
            pixKey: (studio.deposit_pix_key || '').trim(),
            deadlineHours: studio.deposit_deadline_hours || 2,
          }
        : null,
    loyalty: loyaltyCard ? { ...loyaltyCard, reward: loyaltySettings.reward } : null,
    studio: {
      id: studio.id,
      slug: studio.slug,
      name: studio.studio_name || `Studio ${ownerName}`,
      ownerName,
      whatsapp: normalizeWhatsappBR(studio.whatsapp),
      address: studio.address || '',
      mapsUrl: studio.maps_url || '',
      themeVariant: studio.theme_variant === 'luxury' ? 'luxury' : 'rose',
      postBookingMessage: (studio.post_booking_message || '').trim(),
    },
  };
}
