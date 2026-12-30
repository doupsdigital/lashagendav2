import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { sendTelegramMessage } from '@/lib/telegram';
import { trialThermometerMessage, type ThermoEnded, type ThermoLine } from '@/lib/telegram-messages';
import { loadTrialThermometer, type ThermoStudio } from '@/lib/trial-thermometer-data';
import { TRIAL_DAYS } from '@/lib/trial-rules';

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
    const results = await loadTrialThermometer(list as ThermoStudio[]);

    const live: ThermoLine[] = [];
    const ended: ThermoEnded[] = [];
    for (const s of list) {
      const result = results.get(s.id);
      if (!result) continue;
      const trialEnd = Date.parse(s.trial_started_at as string) + TRIAL_DAYS * DAY_MS;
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
