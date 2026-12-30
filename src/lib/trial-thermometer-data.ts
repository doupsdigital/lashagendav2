import { supabaseAdmin } from '@/lib/supabase-admin';
import { trialThermometer, type ThermoResult } from '@/lib/trial-thermometer';
import { SERVICES_EDIT_GRACE_MS } from '@/lib/self-serve-onboarding';

/** Dados do termômetro do teste grátis (2026-12-29), lidos do banco para uma
 *  lista de estúdios. Usado pelo resumo diário (`/api/cron/trial-thermometer`)
 *  e pela página de envio no WhatsApp do admin (escolhe a mensagem). */
export interface ThermoStudio {
  id: string;
  slug: string;
  auth_user_id: string | null;
  onboarding_steps: unknown;
  trial_started_at: string;
}

export async function loadTrialThermometer(studios: ThermoStudio[]): Promise<Map<string, ThermoResult>> {
  const out = new Map<string, ThermoResult>();
  if (studios.length === 0) return out;
  const ids = studios.map((s) => s.id);
  const since = studios.reduce((min, s) => (s.trial_started_at < min ? s.trial_started_at : min), studios[0].trial_started_at);

  const [activity, services, hours, appointments, clients] = await Promise.all([
    supabaseAdmin.from('studio_activity').select('studio_id, kind, day, first_at').in('studio_id', ids).limit(10000),
    supabaseAdmin.from('services').select('studio_id, created_at').in('studio_id', ids).gte('created_at', since).limit(10000),
    supabaseAdmin.from('business_hours').select('studio_id').in('studio_id', ids).limit(10000),
    supabaseAdmin.from('appointments').select('studio_id, origin, created_at').in('studio_id', ids).gte('created_at', since).limit(10000),
    supabaseAdmin.from('clients').select('studio_id, source, created_at').in('studio_id', ids).gte('created_at', since).limit(10000),
  ]);
  for (const r of [activity, services, hours, appointments, clients]) if (r.error) throw r.error;

  for (const s of studios) {
    const start = Date.parse(s.trial_started_at);
    const after = (at: string | null | undefined) => Boolean(at) && Date.parse(at as string) > start;
    const acts = (activity.data ?? []).filter((a) => a.studio_id === s.id && after(a.first_at));
    const has = (kind: string) => acts.some((a) => a.kind === kind);
    const steps = (s.onboarding_steps ?? {}) as Record<string, unknown>;
    const appts = (appointments.data ?? []).filter((a) => a.studio_id === s.id && after(a.created_at));
    const ownClients = (clients.data ?? []).filter((c) => c.studio_id === s.id && after(c.created_at) && c.source === 'manual');

    out.set(
      s.id,
      trialThermometer({
        startedAt: s.trial_started_at,
        visitDays: acts.filter((a) => a.kind === 'visit').map((a) => a.day),
        hasPassword: Boolean(s.auth_user_id),
        coverChanged: has('cover'),
        photoChanged: has('photo'),
        // `services` = adicionou/mudou (desde 2026-12-30). Antes disso só dá
        // para ver serviço novo (criado depois do início do teste).
        servicesEdited:
          has('services') ||
          (services.data ?? []).some((sv) => sv.studio_id === s.id && Date.parse(sv.created_at) - start > SERVICES_EDIT_GRACE_MS),
        hoursSaved: (hours.data ?? []).some((h) => h.studio_id === s.id),
        shared: typeof steps.compartilhar === 'string' && after(steps.compartilhar),
        catalogBookings: appts.filter((a) => a.origin === 'catalog').length,
        ownRecords: appts.filter((a) => a.origin !== 'catalog').length + ownClients.length,
      })
    );
  }
  return out;
}
