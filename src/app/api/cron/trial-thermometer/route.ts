import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { sendTelegramMessage } from '@/lib/telegram';
import { trialThermometerMessage, type ThermoEnded, type ThermoLine } from '@/lib/telegram-messages';
import { trialThermometer } from '@/lib/trial-thermometer';
import { TRIAL_DAYS } from '@/lib/trial-rules';
import { SERVICES_EDIT_GRACE_MS } from '@/lib/self-serve-onboarding';

export const maxDuration = 60;

const DAY_MS = 24 * 60 * 60 * 1000;
/** Quem terminou o teste nesses últimos dias entra no "📊 Terminaram". */
const ENDED_WINDOW_DAYS = 3;

/** GET /api/cron/trial-thermometer (2026-12-29)
 *  1x/dia às 20h de São Paulo (`vercel.json`), protegida por `CRON_SECRET`.
 *  Manda no Telegram o termômetro do teste grátis (`trial-thermometer.ts`):
 *  quentes, mornas e frias, quem termina amanhã, as frias sem senha e, das
 *  que terminaram há pouco, a cor que tinham e se assinaram. Só lê. */
export async function GET(request: Request) {
  const authHeader = request.headers.get('authorization');
  if (!process.env.CRON_SECRET || authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ success: false, message: 'Não autorizado.' }, { status: 401 });
  }

  try {
    const now = Date.now();
    const since = new Date(now - (TRIAL_DAYS + ENDED_WINDOW_DAYS) * DAY_MS).toISOString();
    const { data: studios, error } = await supabaseAdmin
      .from('studios')
      .select('id, slug, plan_status, manual_plan, disabled, auth_user_id, onboarding_steps, trial_started_at, paid_until')
      .gte('trial_started_at', since)
      .eq('manual_plan', false)
      .limit(1000);
    if (error) throw error;

    const list = (studios ?? []).filter((s) => s.trial_started_at && !s.disabled);
    const ids = list.map((s) => s.id as string);
    const none = { data: [], error: null };
    const [activity, services, hours, appointments, clients] = ids.length
      ? await Promise.all([
          supabaseAdmin.from('studio_activity').select('studio_id, kind, day, first_at').in('studio_id', ids).limit(10000),
          supabaseAdmin.from('services').select('studio_id, created_at, updated_at').in('studio_id', ids).limit(10000),
          supabaseAdmin.from('business_hours').select('studio_id').in('studio_id', ids).limit(10000),
          supabaseAdmin.from('appointments').select('studio_id, origin, created_at').in('studio_id', ids).gte('created_at', since).limit(10000),
          supabaseAdmin.from('clients').select('studio_id, source, created_at').in('studio_id', ids).gte('created_at', since).limit(10000),
        ])
      : [none, none, none, none, none];
    for (const r of [activity, services, hours, appointments, clients]) if (r.error) throw r.error;

    const live: ThermoLine[] = [];
    const ended: ThermoEnded[] = [];

    for (const s of list) {
      const startedAt = s.trial_started_at as string;
      const start = Date.parse(startedAt);
      const after = (at: string | null | undefined) => Boolean(at) && Date.parse(at as string) > start;
      const mine = <T extends { studio_id: string }>(rows: T[] | null) => (rows ?? []).filter((r) => r.studio_id === s.id);

      const acts = mine(activity.data as { studio_id: string; kind: string; day: string; first_at: string }[]).filter((a) => after(a.first_at));
      const has = (kind: string) => acts.some((a) => a.kind === kind);
      const steps = (s.onboarding_steps ?? {}) as Record<string, unknown>;
      const appts = mine(appointments.data as { studio_id: string; origin: string; created_at: string }[]).filter((a) => after(a.created_at));
      const ownClients = mine(clients.data as { studio_id: string; source: string; created_at: string }[]).filter(
        (c) => after(c.created_at) && c.source === 'manual'
      );

      const result = trialThermometer({
        startedAt,
        visitDays: acts.filter((a) => a.kind === 'visit').map((a) => a.day),
        hasPassword: Boolean(s.auth_user_id),
        coverChanged: has('cover'),
        photoChanged: has('photo'),
        servicesEdited: mine(services.data as { studio_id: string; created_at: string; updated_at: string | null }[]).some(
          (sv) => Date.parse(sv.updated_at || sv.created_at) - start > SERVICES_EDIT_GRACE_MS
        ),
        hoursSaved: mine(hours.data as { studio_id: string }[]).length > 0,
        shared: typeof steps.compartilhar === 'string' && after(steps.compartilhar),
        catalogBookings: appts.filter((a) => a.origin === 'catalog').length,
        ownRecords: appts.filter((a) => a.origin !== 'catalog').length + ownClients.length,
      });

      const trialEnd = start + TRIAL_DAYS * DAY_MS;
      if (s.plan_status === 'trial' && s.paid_until && Date.parse(s.paid_until) > now) {
        live.push({ slug: s.slug, level: result.level, signals: result.signals, hasPassword: Boolean(s.auth_user_id), endsAt: s.paid_until });
      } else if (trialEnd <= now && trialEnd > now - ENDED_WINDOW_DAYS * DAY_MS) {
        ended.push({ slug: s.slug, level: result.level, paid: s.plan_status === 'active' });
      }
    }

    // Mais quente primeiro; empate, quem termina antes.
    const order = { quente: 0, morna: 1, fria: 2 };
    live.sort((a, b) => order[a.level] - order[b.level] || Date.parse(a.endsAt) - Date.parse(b.endsAt));

    const sent = await sendTelegramMessage(trialThermometerMessage({ at: new Date(now), live, ended, nowMs: now }));
    return NextResponse.json({ success: true, sent, live: live.length, ended: ended.length });
  } catch (error) {
    console.error('[Cron Trial Thermometer] Erro:', error);
    return NextResponse.json({ success: false, message: 'Erro interno.' }, { status: 500 });
  }
}
