import Link from 'next/link';
import { ArrowLeft, MessageCircle } from 'lucide-react';
import { isAdminRequestAuthorized } from '@/lib/admin-session';
import { buildAccessWhatsappMessage, whatsappSendUrl, type AccessMessageKind } from '@/lib/access-whatsapp';
import { appOrigin } from '@/lib/email';
import { formatPhoneBR, normalizeWhatsappBR } from '@/lib/format';
import { PRODUCTION_DOMAIN } from '@/lib/public-url';
import { assignAppShortCode } from '@/lib/short-link';
import { hasPaidAccess, isTrialStudio } from '@/lib/studio-access';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { loadTrialThermometer } from '@/lib/trial-thermometer-data';
import { THERMO_EMOJI } from '@/lib/trial-thermometer';

export const dynamic = 'force-dynamic';

const KIND_LABEL: Record<AccessMessageKind, string> = { access: 'Acesso', help: 'Já mexeu', followup: 'Follow-up (fria)' };
const isKind = (v: unknown): v is AccessMessageKind => v === 'access' || v === 'help' || v === 'followup';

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
export default async function DeliverAccessPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ tipo?: string }>;
}) {
  // O layout já mostra o login; aqui garante que nada é lido sem sessão.
  if (!(await isAdminRequestAuthorized())) return null;

  const { slug } = await params;
  const { tipo } = await searchParams;
  const { data: studio } = await supabaseAdmin
    .from('studios')
    .select('id, slug, owner_name, whatsapp, trial_phone, app_short_code, plan_status, paid_until, manual_plan, auth_user_id, onboarding_steps, trial_started_at')
    .eq('slug', slug.toLowerCase())
    .maybeSingle();

  const paid = Boolean(studio && hasPaidAccess(studio));
  const shortCode = studio && paid ? studio.app_short_code || (await assignAppShortCode(studio.id)) : null;
  const trial = Boolean(studio && isTrialStudio(studio));
  // No teste, o celular é o que ela digitou ao começar (o do catálogo pode
  // ser o do estúdio); na assinatura, o da compra.
  const phone =
    studio && paid
      ? (trial ? normalizeWhatsappBR(studio.trial_phone) : '') || (await purchasePhone(studio.slug)) || normalizeWhatsappBR(studio.whatsapp)
      : '';

  // Teste grátis (2026-12-30): três mensagens. Sem escolha na URL, o
  // termômetro decide — no 1º dia vai o acesso; depois, "Já mexeu" para quem
  // mexeu no catálogo e o follow-up para quem não mexeu.
  const thermo =
    studio && trial && studio.trial_started_at
      ? (await loadTrialThermometer([{ ...studio, trial_started_at: studio.trial_started_at }])).get(studio.id) ?? null
      : null;
  const firstDay = Boolean(studio?.trial_started_at) && Date.now() - Date.parse(studio!.trial_started_at as string) < 24 * 60 * 60 * 1000;
  const suggested: AccessMessageKind = !thermo || firstDay ? 'access' : thermo.level === 'fria' ? 'followup' : 'help';
  const kind: AccessMessageKind = trial && isKind(tipo) ? tipo : trial ? suggested : 'access';

  const message =
    studio && shortCode
      ? buildAccessWhatsappMessage({
          name: studio.owner_name || '',
          slug: studio.slug,
          shortCode,
          origin: appOrigin(),
          productionDomain: PRODUCTION_DOMAIN,
          trialEndsAt: isTrialStudio(studio) ? studio.paid_until : null,
          kind,
        })
      : '';

  return (
    <main className="min-h-screen bg-slate-950 text-white p-5">
      <div className="max-w-md mx-auto space-y-5">
        <Link href="/admin/catalogos" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-400">
          <ArrowLeft className="w-4 h-4" /> Estúdios
        </Link>
        <h1 className="font-serif text-2xl font-bold">{trial ? 'Mensagem no WhatsApp' : 'Enviar acesso no WhatsApp'}</h1>

        {!studio && <p className="text-slate-300">Não encontrei o estúdio “{slug}”.</p>}
        {studio && !paid && (
          <p className="text-amber-300">{studio.owner_name || studio.slug} {isTrialStudio(studio) ? 'terminou o teste grátis' : 'não está com o pagamento em dia'}. Confira antes de enviar o acesso.</p>
        )}
        {studio && paid && !message && <p className="text-red-300">Não consegui gerar o link de acesso. Atualize a página.</p>}

        {studio && message && (
          <>
            {trial && (
              <div className="space-y-2">
                <div className="grid grid-cols-3 gap-2">
                  {(['access', 'help', 'followup'] as AccessMessageKind[]).map((k) => (
                    <Link
                      key={k}
                      href={`/admin/entregar/${encodeURIComponent(studio.slug)}?tipo=${k}`}
                      replace
                      className={`rounded-xl border px-2 py-2.5 text-center text-sm font-bold ${
                        k === kind ? 'border-emerald-500 bg-emerald-600/20 text-emerald-200' : 'border-slate-700 text-slate-300'
                      }`}
                    >
                      {KIND_LABEL[k]}
                    </Link>
                  ))}
                </div>
                {thermo && (
                  <p className="text-xs text-slate-400">
                    Termômetro: {THERMO_EMOJI[thermo.level]} {thermo.level}
                    {thermo.signals.length ? ` — ${thermo.signals.join(', ')}` : ' — não mexeu'}
                    {` · sugestão: ${KIND_LABEL[suggested]}`}
                  </p>
                )}
              </div>
            )}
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
