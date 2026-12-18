import 'server-only';
import { supabaseAdmin } from '../supabase-admin';
import { countsForLoyalty, loyaltyCard, nextLoyaltyStartedAt, type LoyaltyCard, type LoyaltySettings } from './loyalty';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Grava a configuração do cartão (já conferida por `cleanLoyaltySettings`).
 *  A data de início só é gravada na primeira vez que liga. */
export async function saveLoyaltySettings(
  studioId: string,
  data: Omit<LoyaltySettings, 'startedAt'>,
  previousStartedAt: string | null
): Promise<LoyaltySettings | null> {
  const startedAt = nextLoyaltyStartedAt(previousStartedAt, data.enabled, new Date().toISOString());
  const { error } = await supabaseAdmin
    .from('studios')
    .update({
      loyalty_enabled: data.enabled,
      loyalty_goal: data.goal,
      loyalty_reward: data.reward || null,
      loyalty_service_ids: data.serviceIds,
      loyalty_started_at: startedAt,
    })
    .eq('id', studioId);
  if (error) {
    console.error('[loyalty-service] gravação:', error.message);
    return null;
  }
  return { ...data, startedAt };
}

/** Cartão de cada cliente da lista (só clientes do estúdio). Quem não aparece
 *  no mapa tem o cartão vazio. Chame só com o cartão valendo (`loyaltyActive`). */
export async function getLoyaltyCards(
  studioId: string,
  settings: LoyaltySettings,
  clientIds: string[]
): Promise<Record<string, LoyaltyCard>> {
  const ids = [...new Set(clientIds.filter((id) => UUID_RE.test(id)))];
  const out: Record<string, LoyaltyCard> = {};
  if (!settings.startedAt || ids.length === 0) return out;

  for (let i = 0; i < ids.length; i += 100) {
    const chunk = ids.slice(i, i + 100);
    const [clientsRes, apptsRes] = await Promise.all([
      supabaseAdmin.from('clients').select('id, loyalty_used').eq('studio_id', studioId).in('id', chunk),
      supabaseAdmin
        .from('appointments')
        .select('client_id, status, starts_at, appointment_items(service_id)')
        .eq('studio_id', studioId)
        .eq('status', 'completed')
        .gte('starts_at', settings.startedAt)
        .in('client_id', chunk)
        .limit(5000),
    ]);
    if (clientsRes.error || apptsRes.error) {
      console.error('[loyalty-service] cartões:', clientsRes.error?.message || apptsRes.error?.message);
      continue;
    }
    const counted: Record<string, number> = {};
    type Appt = { client_id: string; status: string; starts_at: string; appointment_items: { service_id: string | null }[] | null };
    for (const a of (apptsRes.data || []) as Appt[]) {
      const serviceIds = (a.appointment_items || []).map((item) => item.service_id);
      if (countsForLoyalty({ status: a.status, starts_at: a.starts_at, serviceIds }, settings)) {
        counted[a.client_id] = (counted[a.client_id] || 0) + 1;
      }
    }
    for (const c of (clientsRes.data || []) as { id: string; loyalty_used: number | null }[]) {
      out[c.id] = loyaltyCard(counted[c.id] || 0, c.loyalty_used || 0, settings.goal);
    }
  }
  return out;
}

export type RedeemResult = { ok: true; card: LoyaltyCard } | { ok: false; reason: 'not_found' | 'not_ready' | 'error' };

/** "Prêmio usado": troca N selos pelo prêmio. Só com o cartão completo; a
 *  gravação confere o valor antigo (dois toques seguidos não trocam duas vezes). */
export async function redeemLoyalty(studioId: string, clientId: string, settings: LoyaltySettings): Promise<RedeemResult> {
  if (!UUID_RE.test(clientId)) return { ok: false, reason: 'not_found' };
  const { data: client, error } = await supabaseAdmin
    .from('clients')
    .select('id, loyalty_used')
    .eq('studio_id', studioId)
    .eq('id', clientId)
    .maybeSingle();
  if (error) {
    console.error('[loyalty-service] prêmio:', error.message);
    return { ok: false, reason: 'error' };
  }
  if (!client) return { ok: false, reason: 'not_found' };

  const card = (await getLoyaltyCards(studioId, settings, [clientId]))[clientId];
  if (!card?.ready) return { ok: false, reason: 'not_ready' };

  const used = (client.loyalty_used as number | null) || 0;
  const { data: updated, error: updateError } = await supabaseAdmin
    .from('clients')
    .update({ loyalty_used: used + settings.goal })
    .eq('studio_id', studioId)
    .eq('id', clientId)
    .eq('loyalty_used', used)
    .select('id');
  if (updateError) {
    console.error('[loyalty-service] prêmio (gravação):', updateError.message);
    return { ok: false, reason: 'error' };
  }
  if (!updated || updated.length === 0) return { ok: false, reason: 'not_ready' };
  return { ok: true, card: loyaltyCard(card.stamps + used, used + settings.goal, settings.goal) };
}
