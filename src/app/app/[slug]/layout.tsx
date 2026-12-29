import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { after } from 'next/server';
import { recordStudioActivity } from '@/lib/studio-activity';
import { getProfessionalSessionSlug, isProfessionalRequestAuthorized } from '@/lib/professional-session';
import { getStudioBySlug, getStudioForProfessionalApp } from '@/lib/studio-service';
import { PRODUCTION_DOMAIN } from '@/lib/public-url';
import { ServiceWorkerRegister } from '@/components/app-shell/ServiceWorkerRegister';
import { BottomNav } from '@/components/app-shell/BottomNav';
import { OrientationLock } from '@/components/app-shell/OrientationLock';
import { WelcomeOnboarding } from '@/components/app-shell/WelcomeOnboarding';
import { AppPostHogTracker } from '@/components/app-shell/AppPostHogTracker';
import { LapsedBanner } from '@/components/billing/LapsedBanner';
import { TrialBanner } from '@/components/billing/TrialBanner';
import { AccessReminderCard } from '@/components/app-shell/AccessReminderCard';
import { assignAppShortCode } from '@/lib/short-link';
import { AppMenuProvider } from '@/components/app-shell/AppSideMenu';
import { ProfessionalLoginForm } from '@/components/auth/ProfessionalLoginForm';
import { AppThemeSync } from '@/components/app-shell/AppThemeSync';
import { appThemeScript } from '@/lib/app-theme';

interface AppLayoutProps {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}

/** Sobrescreve o manifest herdado da raiz (`start_url: '/'`, a landing page
 *  de vendas) pelo manifest dinâmico escopado desse catálogo — sem isso,
 *  instalar o PWA a partir de qualquer tela daqui abria a home de vendas
 *  depois de instalado, não o app da profissional.
 *
 *  Só devolve esse manifest quando a sessão é válida: sem isso, o Chrome
 *  considerava a tela de "link inválido" instalável e oferecia o app antes
 *  do login (achado testando no celular) — sem sessão, cai de volta no
 *  manifest raiz (inofensivo, é o mesmo já usado pela home de vendas).
 *
 *  Título/descrição/OG também precisam de override próprio aqui — sem isso,
 *  herdava o texto genérico da home de vendas ("StudioMenu — Catálogos
 *  Digitais de Alta Conversão..."), que é o que aparecia no preview do
 *  WhatsApp quando ela mandava o link do app pra cliente (bug real
 *  reportado, 2026-09-28). Não depende de sessão — o crawler do WhatsApp
 *  não necessariamente carrega o cookie ao seguir o redirect do link de
 *  login, e o nome do studio/foto de capa já são públicos mesmo (mesmos
 *  dados que aparecem no catálogo público dela). */
export async function generateMetadata({ params }: AppLayoutProps): Promise<Metadata> {
  const { slug } = await params;
  const [isAuthenticated, studio] = await Promise.all([
    isProfessionalRequestAuthorized(slug),
    getStudioBySlug(slug),
  ]);
  const displayName = studio ? studio.studio_name || studio.owner_name : '';

  const base: Metadata = studio
    ? {
        title: `${displayName} — LashAgenda`,
        description: 'Acesse seu catálogo digital e faça as edições que quiser, direto pelo celular.',
        openGraph: {
          title: `${displayName} — LashAgenda`,
          description: 'Acesse seu catálogo digital e faça as edições que quiser, direto pelo celular.',
          images: [
            {
              url: `https://${PRODUCTION_DOMAIN}/api/og/catalog/${slug}`,
              width: 1200,
              height: 630,
            },
          ],
          type: 'website',
        },
      }
    : {};

  if (!isAuthenticated) return base;
  return { ...base, manifest: `/app/${slug}/manifest.webmanifest` };
}

export default async function ProfessionalAppLayout({ children, params }: AppLayoutProps) {
  const { slug } = await params;
  const isAuthenticated = await isProfessionalRequestAuthorized(slug);

  if (!isAuthenticated) {
    // Endereço trocado na Config (F10.3): o app instalado continua abrindo o
    // endereço antigo. Se esse endereço não existe mais e a sessão deste
    // aparelho é de um estúdio que existe, leva para lá.
    const sessionSlug = await getProfessionalSessionSlug();
    if (sessionSlug && sessionSlug !== slug) {
      const [requested, current] = await Promise.all([getStudioBySlug(slug), getStudioBySlug(sessionSlug)]);
      if (!requested && current) redirect(`/app/${sessionSlug}/inicio`);
    }
    // Sem sessão (F12.2): o app instalado cai aqui quando o acesso do
    // aparelho vence (90 dias) ou quando o iPhone guarda o app separado do
    // Safari. Leva para o login em vez de um beco sem saída. Não diz se o
    // endereço existe.
    // Login aqui mesmo, sem ir para `/entrar`: o app instalado só enxerga
    // `/app/<slug>/` (ver `ProfessionalLoginForm`).
    return <ProfessionalLoginForm inApp />;
  }

  // Prévia (ainda não pagou) não tem navegação entre abas — só o Início.
  // Mesma leitura repetida pelas páginas de cada aba, custo desprezível.
  const studio = await getStudioForProfessionalApp(slug);
  const showNav = Boolean(studio) && studio?.plan_status !== 'preview';
  // Acesso vencido (F11.7): app só para consulta, aviso em todas as telas.
  // Teste grátis (2026-12-23): faixa própria, rodando ou acabado.
  const trial = studio?.plan_status === 'trial' && !studio.manual_plan;
  const lapsed = !trial && Boolean(studio) && studio?.plan_status !== 'preview' && !studio?.has_paid_access;
  // Sem senha/Google vinculado (2026-12-29): card para criar, com o link fixo
  // do app para guardar. Prévia não tem app de verdade; vencida só consulta.
  const needsAccess = Boolean(studio) && !studio?.auth_user_id && studio?.plan_status !== 'preview' && !lapsed;
  // Termômetro do teste (2026-12-29): marca que ela abriu o app hoje, depois
  // de a tela já ter saído.
  if (studio && studio.plan_status !== 'preview') {
    const studioId = studio.id;
    after(() => recordStudioActivity(studioId, ['visit']));
  }
  const shortCode = needsAccess && studio ? studio.app_short_code || (await assignAppShortCode(studio.id)) : null;

  return (
    <div className={`pro-app-shell min-h-screen bg-cream text-ink font-body-pro ${showNav ? 'pb-20' : ''}`}>
      {/* Tema do app (Configurações → Aparência do app): aplicado antes da
       *  tela aparecer, para não piscar no Rosé. */}
      <script dangerouslySetInnerHTML={{ __html: appThemeScript(studio?.app_theme ?? 'rose') }} />
      <AppThemeSync theme={studio?.app_theme ?? 'rose'} />
      <ServiceWorkerRegister />
      <Suspense fallback={null}>
        <OrientationLock />
      </Suspense>
      {studio && (
        <AppPostHogTracker
          slug={slug}
          planStatus={studio.plan_status}
          clientName={studio.client_name}
          studioName={studio.studio_name}
        />
      )}
      {/* Boas-vindas só para quem já tem o app completo (pagante). */}
      {studio?.has_paid_access && <WelcomeOnboarding slug={slug} />}
      {lapsed && <LapsedBanner slug={slug} />}
      {trial && studio && <TrialBanner checkoutRef={studio.cakto_checkout_ref} endsAt={studio.paid_until} />}
      {needsAccess && studio && <AccessReminderCard slug={slug} email={studio.billing_email ?? ''} shortCode={shortCode} />}
      {/* Menu lateral (☰ no topo): mesma regra da barra de baixo. */}
      <AppMenuProvider
        value={
          showNav && studio
            ? {
                slug,
                studioName: studio.studio_name || studio.client_name,
                hasPro: studio.has_pro,
                showPlan: !studio.manual_plan,
              }
            : null
        }
      >
        {children}
      </AppMenuProvider>
      {showNav && <BottomNav slug={slug} />}
    </div>
  );
}
