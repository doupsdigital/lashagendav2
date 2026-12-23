import Link from 'next/link';
import { ArrowLeft, MessageCircle } from 'lucide-react';
import { isAdminRequestAuthorized } from '@/lib/admin-session';
import { buildAccessWhatsappMessage, whatsappSendUrl } from '@/lib/access-whatsapp';
import { appOrigin } from '@/lib/email';
import { formatPhoneBR, normalizeWhatsappBR } from '@/lib/format';
import { PRODUCTION_DOMAIN } from '@/lib/public-url';
import { assignAppShortCode } from '@/lib/short-link';
import { hasPaidAccess, isTrialStudio } from '@/lib/studio-access';
import { supabaseAdmin } from '@/lib/supabase-admin';

export const dynamic = 'force-dynamic';

/** Celular digitado na compra (é o dela; o do catálogo pode ser do estúdio). */
async function purchasePhone(slug: string): Promise<string> {
  const { data } = await supabaseAdmin
    .from('cakto_events')
    .select('payload')
    .eq('slug', slug)
    .eq('result', 'processed')
    .order('received_at', { ascending: false })
    .limit(10);
  for (const row of data ?? []) {
    const customer = row.payload?.data?.customer;
    const phone = normalizeWhatsappBR(String(customer?.phone ?? customer?.cellphone ?? customer?.mobile ?? ''));
    if (phone) return phone;
  }
  return '';
}

/** Entrega do acesso pelo WhatsApp (2026-12-23), aberta pelo botão do aviso de
 *  venda no Telegram. O link de acesso só aparece aqui, atrás da senha do
 *  admin: o Telegram nunca recebe o link. */
export default async function DeliverAccessPage({ params }: { params: Promise<{ slug: string }> }) {
  // O layout já mostra o login; aqui garante que nada é lido sem sessão.
  if (!(await isAdminRequestAuthorized())) return null;

  const { slug } = await params;
  const { data: studio } = await supabaseAdmin
    .from('studios')
    .select('id, slug, owner_name, whatsapp, app_short_code, plan_status, paid_until, manual_plan')
    .eq('slug', slug.toLowerCase())
    .maybeSingle();

  const paid = Boolean(studio && hasPaidAccess(studio));
  const shortCode = studio && paid ? studio.app_short_code || (await assignAppShortCode(studio.id)) : null;
  const phone = studio && paid ? (await purchasePhone(studio.slug)) || normalizeWhatsappBR(studio.whatsapp) : '';
  const message =
    studio && shortCode
      ? buildAccessWhatsappMessage({
          name: studio.owner_name || '',
          slug: studio.slug,
          shortCode,
          origin: appOrigin(),
          productionDomain: PRODUCTION_DOMAIN,
          trialEndsAt: isTrialStudio(studio) ? studio.paid_until : null,
        })
      : '';

  return (
    <main className="min-h-screen bg-slate-950 text-white p-5">
      <div className="max-w-md mx-auto space-y-5">
        <Link href="/admin/catalogos" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-400">
          <ArrowLeft className="w-4 h-4" /> Estúdios
        </Link>
        <h1 className="font-serif text-2xl font-bold">Enviar acesso no WhatsApp</h1>

        {!studio && <p className="text-slate-300">Não encontrei o estúdio “{slug}”.</p>}
        {studio && !paid && (
          <p className="text-amber-300">{studio.owner_name || studio.slug} {isTrialStudio(studio) ? 'terminou o teste grátis' : 'não está com o pagamento em dia'}. Confira antes de enviar o acesso.</p>
        )}
        {studio && paid && !message && <p className="text-red-300">Não consegui gerar o link de acesso. Atualize a página.</p>}

        {studio && message && (
          <>
            <div>
              <p className="text-lg font-bold">{studio.owner_name || studio.slug}</p>
              <p className="text-slate-400">{phone ? formatPhoneBR(phone.replace(/^55/, '')) : 'Compra sem celular'}</p>
            </div>
            {phone ? (
              <a
                href={whatsappSendUrl(phone, message)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 w-full rounded-2xl bg-emerald-600 px-5 py-4 text-base font-bold text-white"
              >
                <MessageCircle className="w-5 h-5" /> Abrir conversa no WhatsApp
              </a>
            ) : (
              <p className="text-amber-300">Copie a mensagem abaixo e envie por outro contato.</p>
            )}
            <p className="whitespace-pre-wrap break-words select-all rounded-2xl border border-slate-800 bg-slate-900 p-4 text-[15px] leading-relaxed text-slate-200">
              {message}
            </p>
          </>
        )}
      </div>
    </main>
  );
}
