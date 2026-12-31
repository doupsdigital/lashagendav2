import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { checkRateLimit } from '@/lib/rate-limit';
import { accessDeliveryUrl, sendTelegramMessage } from '@/lib/telegram';
import { emailProblemMessage } from '@/lib/telegram-messages';
import { blocksEmail, emailProblemFromEvent, emailProblemReason, isValidResendSignature } from '@/lib/resend-webhook';
import { blockEmail } from '@/lib/email-blocklist';
import { hasPaidAccess } from '@/lib/studio-access';

/** POST /api/email/resend-webhook (2026-12-23)
 *
 *  O Resend avisa aqui quando um e-mail não chega (recusado, atrasado…). O
 *  "e-mail enviado" do aviso de venda só diz que o Resend aceitou; quem conta
 *  se chegou é este webhook. Vira um aviso no Telegram, com o botão para
 *  mandar o acesso pelo WhatsApp.
 *
 *  2026-12-31: recusa/falha/bloqueio põe o endereço na lista de bloqueados
 *  (não recebe mais nada) e avisa só na primeira vez, em silêncio (sem som no
 *  Telegram). Atraso não avisa: se virar recusa, chega o aviso da recusa. */
export async function POST(request: Request) {
  const body = await request.text();
  const valid = isValidResendSignature({
    secret: process.env.RESEND_WEBHOOK_SECRET,
    id: request.headers.get('svix-id'),
    timestamp: request.headers.get('svix-timestamp'),
    signature: request.headers.get('svix-signature'),
    body,
    nowMs: Date.now(),
  });
  if (!valid) return NextResponse.json({ ok: false }, { status: 401 });

  try {
    const payload = JSON.parse(body);
    const problem = emailProblemFromEvent(payload?.type);
    if (!problem) return NextResponse.json({ ok: true, ignored: true });

    const data = payload.data ?? {};
    // A conta do Resend pode ter outros produtos: só interessa o LashAgenda.
    if (typeof data.from === 'string' && !/lashagenda/i.test(data.from)) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    // O mesmo problema do mesmo e-mail avisa uma vez só (o Resend repete).
    if (!(await checkRateLimit(`resend:${problem}:${data.email_id ?? 'sem-id'}`, 1, 24 * 60 * 60))) {
      return NextResponse.json({ ok: true, repeated: true });
    }

    const to = String((Array.isArray(data.to) ? data.to[0] : data.to) ?? '').trim().toLowerCase();
    if (!blocksEmail(problem)) return NextResponse.json({ ok: true, ignored: true });
    const reason = emailProblemReason(data, problem);
    // Já bloqueado antes: não avisa de novo.
    if (to && !(await blockEmail(to, problem, reason))) {
      return NextResponse.json({ ok: true, alreadyBlocked: true });
    }

    const { data: studio } = to
      ? await supabaseAdmin
          .from('studios')
          .select('slug, owner_name, plan_status, paid_until, manual_plan')
          .eq('billing_email', to)
          .order('updated_at', { ascending: false })
          .limit(1)
          .maybeSingle()
      : { data: null };

    await sendTelegramMessage(
      emailProblemMessage({
        problem,
        subject: typeof data.subject === 'string' ? data.subject : null,
        name: studio?.owner_name ?? null,
        slug: studio?.slug ?? null,
        to: to || null,
        reason,
        at: new Date(),
      }),
      studio && hasPaidAccess(studio) ? { text: '💬 Enviar acesso no WhatsApp', url: accessDeliveryUrl(studio.slug) } : undefined,
      { silent: true }
    );
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('[Resend Webhook] Exceção:', error);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
