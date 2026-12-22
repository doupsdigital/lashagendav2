import { notFound, redirect } from 'next/navigation';
import { Settings } from 'lucide-react';
import { getStudioForProfessionalApp } from '@/lib/studio-service';
import { isProfessionalRequestAuthorized } from '@/lib/professional-session';
import { getBusinessProfile } from '@/lib/studio/business-service';
import { getBookingRules } from '@/lib/studio/booking-rules-service';
import { linkQrDataUrl } from '@/lib/studio/link-qr';
import { getLinkedAccountEmail } from '@/lib/studio/account-service';
import { getBusinessHours, getScheduleBlocks } from '@/lib/scheduling/config-service';
import { getManualBookingServices } from '@/lib/scheduling/agenda-service';
import { ConfigAccordion } from '@/components/config/ConfigAccordion';
import { PageTitleBar } from '@/components/app-shell/PageTitleBar';

interface ConfigPageProps {
  params: Promise<{ slug: string }>;
}

export default async function ConfigPage({ params }: ConfigPageProps) {
  const { slug } = await params;
  // "Meu negócio" traz WhatsApp e endereço: sem sessão não lê nada.
  if (!(await isProfessionalRequestAuthorized(slug))) return null;
  const order = await getStudioForProfessionalApp(slug);

  if (!order) notFound();
  // Prévia não tem Config (sem navegação entre abas, ver layout.tsx).
  if (order.plan_status === 'preview') redirect(`/app/${slug}/inicio`);

  const [businessHours, scheduleBlocks, business, bookingRules, linkQr, accountEmail, services] = await Promise.all([
    getBusinessHours(order.id),
    getScheduleBlocks(order.id),
    getBusinessProfile(order.id),
    getBookingRules(order.id),
    linkQrDataUrl(slug),
    getLinkedAccountEmail(order.auth_user_id),
    // Cartão fidelidade: ela marca quais serviços contam selo (só com o Pro).
    order.has_pro ? getManualBookingServices(order.id) : Promise.resolve([]),
  ]);
  if (!business || !bookingRules) notFound();

  return (
    <>
      <PageTitleBar title="Configurações" icon={<Settings className="w-5 h-5 text-ink-soft" />} slug={slug} />
      <main className="max-w-md mx-auto px-5 pt-6 pb-6 flex flex-col gap-5">
        <ConfigAccordion
          slug={slug}
          businessHours={businessHours}
          scheduleBlocks={scheduleBlocks}
          bookingEnabled={order.has_paid_access}
          agendaPaused={order.agenda_paused}
          appTheme={order.app_theme}
          authUserId={order.auth_user_id}
          business={business}
          bookingRules={bookingRules}
          linkQr={linkQr}
          accountEmail={accountEmail}
          deposit={order.deposit}
          loyalty={order.loyalty}
          loyaltyServices={services.map((s) => ({ id: s.id, title: s.title }))}
          hasPro={order.has_pro}
        />
      </main>
    </>
  );
}
