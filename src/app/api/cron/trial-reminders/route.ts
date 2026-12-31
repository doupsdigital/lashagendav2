import { NextResponse } from 'next/server';
import { studioCheckoutRef } from '@/lib/ad-origin';
import { checkoutUrl } from '@/lib/cakto-checkout';
import { buildTrialReminderEmail, sendEmail } from '@/lib/email';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { warnTrialDeletions } from '@/lib/trial-cleanup';
import { trialReminderDue } from '@/lib/trial-rules';

export const maxDuration = 60;

/** Por rodada: cabe com folga no tempo da função e no limite de envios do
 *  Resend. Quem acaba antes vai primeiro; o resto fica para o dia seguinte. */
const MAX_PER_RUN = 40;
const PAUSE_MS = 500;

/** GET /api/cron/trial-reminders (2026-12-23)
 *  1x/dia às 10h de São Paulo (`vercel.json`), protegida por `CRON_SECRET`.
 *  Lembretes do teste grátis: dia 2, dia 5 e último dia (`trialReminderDue`).
 *
 *  Só quem ainda está em `trial` e dentro do prazo: pagou, acabou, foi
 *  desligada ou liberada à mão, para de receber. `trial_reminder_sent` é
 *  marcado ANTES do envio, então duas rodadas juntas não mandam em dobro; se
 *  o envio falha, volta atrás e a rodada seguinte tenta de novo.
 *
 *  Também avisa quem terá o teste apagado (`trial-cleanup.ts`); quem apaga é
 *  a rotina da madrugada, `cleanup-previews`. */
export async function GET(request: Request) {
  const authHeader = request.headers.get('authorization');
  if (!process.env.CRON_SECRET || authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ success: false, message: 'Não autorizado.' }, { status: 401 });
  }

  try {
    const { data: trials, error } = await supabaseAdmin
      .from('studios')
      .select('id, slug, owner_name, billing_email, app_short_code, plan_status, preview_code, ad_origin, trial_started_at, paid_until, trial_reminder_sent')
      .eq('plan_status', 'trial')
      .eq('manual_plan', false)
      .eq('disabled', false)
      .gt('paid_until', new Date().toISOString())
      .not('billing_email', 'is', null)
      .not('app_short_code', 'is', null)
      .order('paid_until', { ascending: true })
      .limit(1000);
    if (error) throw error;

    const candidates = (trials ?? []).flatMap((s) => {
      const step = trialReminderDue({ startedAt: s.trial_started_at, endsAt: s.paid_until, lastSent: s.trial_reminder_sent });
      return step ? [{ s, step }] : [];
    });

    // Assinou por outra prévia, com o mesmo e-mail: já é cliente, não lembra.
    const next = candidates.slice(0, MAX_PER_RUN);
    const { data: payers, error: payersError } = next.length
      ? await supabaseAdmin.from('studios').select('billing_email').eq('plan_status', 'active').in('billing_email', next.map((x) => x.s.billing_email as string))
      : { data: [], error: null };
    if (payersError) throw payersError;
    const paying = new Set((payers ?? []).map((p) => p.billing_email));
    const due = next.filter((x) => !paying.has(x.s.billing_email));

    let sent = 0;
    let failed = 0;
    for (const { s, step } of due) {
      const { data: claimed, error: claimError } = await supabaseAdmin
        .from('studios')
        .update({ trial_reminder_sent: step })
        .eq('id', s.id)
        .eq('plan_status', 'trial')
        .eq('trial_reminder_sent', s.trial_reminder_sent)
        .select('id');
      if (claimError) throw claimError;
      if (!claimed?.length) continue;

      const result = await sendEmail({
        to: s.billing_email as string,
        ...buildTrialReminderEmail({
          step,
          name: s.owner_name || '',
          slug: s.slug,
          shortCode: s.app_short_code as string,
          endsAt: s.paid_until as string,
          checkoutUrl: checkoutUrl('mensal', studioCheckoutRef(s)),
        }),
      });
      if (result.ok) {
        sent += 1;
      } else if (result.blocked) {
        // Endereço recusado antes: conta como feito, não tenta de novo amanhã.
        failed += 1;
      } else {
        failed += 1;
        console.error('[Cron Trial Reminders] Envio falhou:', s.slug, result.error);
        await supabaseAdmin.from('studios').update({ trial_reminder_sent: s.trial_reminder_sent }).eq('id', s.id).eq('trial_reminder_sent', step);
      }
      await new Promise((r) => setTimeout(r, PAUSE_MS));
    }
    // Fora do limite dos lembretes de propósito: poucos por dia bastam.
    const deletionWarnings = await warnTrialDeletions(20);
    return NextResponse.json({ success: true, sent, failed, deletionWarnings });
  } catch (error) {
    console.error('[Cron Trial Reminders Exception]:', error);
    return NextResponse.json({ success: false, message: 'Erro interno.' }, { status: 500 });
  }
}
