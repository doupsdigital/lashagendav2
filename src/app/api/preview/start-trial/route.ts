import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { cleanAccessEmail } from '@/lib/auth/access-rules';
import { buildAccessEmail, sendEmail } from '@/lib/email';
import { markPreviewStep } from '@/lib/preview-origin';
import { getOwnPreview } from '@/lib/preview-owner';
import { PREVIEW_SESSION_COOKIE, readPreviewSession } from '@/lib/preview-session';
import { createProfessionalSessionValue, PROFESSIONAL_SESSION_COOKIE } from '@/lib/professional-session';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { assignAppShortCode } from '@/lib/short-link';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { accessDeliveryUrl, sendTelegramMessage } from '@/lib/telegram';
import { trialStartedMessage } from '@/lib/telegram-messages';
import { TESTE_GRATIS_ATIVO } from '@/lib/teste-gratis';
import { cleanTrialPhone, trialEndsAt } from '@/lib/trial-rules';

const fail = (status: number, code: string, message: string, field?: 'email' | 'whatsapp') =>
  NextResponse.json({ success: false, code, message, field }, { status });

/** Entra direto no app (mesmo cookie do `activation-status`). */
function enterApp(slug: string) {
  const res = NextResponse.json({ success: true, redirectTo: `/app/${slug}/primeiros-passos` });
  res.cookies.set(PROFESSIONAL_SESSION_COOKIE, createProfessionalSessionValue(slug), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 90,
  });
  return res;
}

/** Teste já começado por ESTE navegador (segundo toque, ou ela voltou à
 *  página): só entra, sem reiniciar os dias. */
async function ownRunningTrial(): Promise<string | null> {
  const session = readPreviewSession((await cookies()).get(PREVIEW_SESSION_COOKIE)?.value);
  if (!session) return null;
  const { data } = await supabaseAdmin.from('studios').select('slug, plan_status, preview_code').eq('slug', session.slug).maybeSingle();
  return data && data.plan_status === 'trial' && data.preview_code === session.previewCode ? (data.slug as string) : null;
}

/** POST /api/preview/start-trial  { email, whatsapp }
 *
 *  Teste grátis de 7 dias (2026-12-23): a prévia deste navegador vira o estúdio
 *  de verdade, com o plano básico, sem cartão. O Pro continua bloqueado. */
export async function POST(request: Request) {
  try {
    if (!(await checkRateLimit(`start-trial:${getClientIp(request)}`, 10, 60 * 60))) {
      return fail(429, 'rate_limited', 'Muitas tentativas. Aguarde um pouco e tente de novo.');
    }

    const running = await ownRunningTrial();
    if (running) return enterApp(running);

    if (!TESTE_GRATIS_ATIVO) return fail(403, 'trial_off', 'O teste grátis não está disponível agora.');

    const body = await request.json().catch(() => null);
    const email = cleanAccessEmail(body?.email);
    if (!email) return fail(400, 'invalid_email', 'Esse e-mail não parece certo. Confira.', 'email');
    const phone = cleanTrialPhone(body?.whatsapp);
    if (!phone) return fail(400, 'invalid_whatsapp', 'Confira o WhatsApp: DDD e o número com 9 na frente.', 'whatsapp');

    // Dois toques quase juntos: o primeiro pode ter começado o teste no meio
    // deste pedido. Antes de recusar, confere se o teste já é dela.
    const failUnlessRunning = async (...args: Parameters<typeof fail>) => {
      const slug = await ownRunningTrial();
      return slug ? enterApp(slug) : fail(...args);
    };

    const preview = await getOwnPreview();
    if (!preview) return failUnlessRunning(409, 'preview_expired', 'Sua prévia venceu. Crie de novo com o seu nome, leva só alguns segundos.');

    // Quem já testou ou já é cliente com este e-mail entra no que já tem.
    const { data: known, error: knownError } = await supabaseAdmin
      .from('studios')
      .select('id')
      .eq('billing_email', email)
      .neq('plan_status', 'preview')
      .limit(1);
    if (knownError) throw knownError;
    if (known?.length) return failUnlessRunning(409, 'already_used', 'Esse e-mail já tem um LashAgenda. Entre no seu app ou assine para continuar.', 'email');

    const endsAt = trialEndsAt();
    // `.eq('plan_status', 'preview')`: dois toques juntos, só um começa.
    const { data: started, error } = await supabaseAdmin
      .from('studios')
      .update({
        plan_status: 'trial',
        trial_started_at: new Date().toISOString(),
        trial_phone: phone,
        paid_until: endsAt,
        preview_expires_at: null,
        whatsapp: phone,
        billing_email: email,
      })
      .eq('id', preview.id)
      .eq('plan_status', 'preview')
      .select('slug, owner_name, app_short_code');
    if (error?.code === '23505') {
      return failUnlessRunning(409, 'already_used', 'Esse WhatsApp já usou o teste grátis. Entre no seu app ou assine para continuar.', 'whatsapp');
    }
    if (error) throw error;
    const studio = started?.[0];
    if (!studio) return failUnlessRunning(409, 'preview_expired', 'Não encontramos sua prévia. Atualize a página e tente de novo.');

    // Daqui em diante o teste já começou: nada pode impedir a entrada dela.
    await markPreviewStep(preview.id, 'trial_at');
    try {
      const shortCode = (studio.app_short_code as string | null) || (await assignAppShortCode(preview.id));
      const sent = shortCode
        ? await sendEmail({ to: email, ...buildAccessEmail({ name: studio.owner_name, slug: studio.slug, shortCode, trialEndsAt: endsAt }) })
        : { ok: false, error: 'sem código curto' };
      await sendTelegramMessage(
        trialStartedMessage({
          name: studio.owner_name,
          slug: studio.slug,
          endsAt,
          emailNote: sent.ok ? 'e-mail de acesso enviado' : sent.blocked ? 'e-mail NÃO enviado: esse endereço já foi recusado antes' : `e-mail FALHOU (${sent.error})`,
          at: new Date(),
        }),
        { text: '💬 Chamar no WhatsApp', url: accessDeliveryUrl(studio.slug) }
      );
    } catch (notifyError) {
      console.error('[Start Trial] Aviso falhou:', notifyError);
    }
    return enterApp(studio.slug);
  } catch (error) {
    console.error('[Start Trial Exception]:', error);
    return fail(500, 'error', 'Não conseguimos começar seu teste agora. Tente de novo em instantes.');
  }
}
