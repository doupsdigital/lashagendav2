import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ChevronLeft, ChevronRight, Calendar } from 'lucide-react';
import { getStudioForProfessionalApp } from '@/lib/studio-service';
import { isProfessionalRequestAuthorized } from '@/lib/professional-session';
import { getAppointmentsForDay, getAppointmentsForRange, getPendingAppointments, getManualBookingServices, getStudioClient } from '@/lib/scheduling/agenda-service';
import { getBusinessHours, getScheduleBlocks } from '@/lib/scheduling/config-service';
import { getSheetHighlights } from '@/lib/clients/client-sheet-service';
import { loyaltyActive } from '@/lib/clients/loyalty';
import { getLoyaltyCards } from '@/lib/clients/loyalty-service';
import { getWeekdayForDate } from '@/lib/scheduling/availability';
import { GradientHeader } from '@/components/app-shell/GradientHeader';
import { PageTitleBar } from '@/components/app-shell/PageTitleBar';
import { MarkAgendaVisited } from '@/components/app-shell/MarkAgendaVisited';
import { AgendaClient } from '@/components/agenda/AgendaClient';

interface AgendaPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ date?: string; view?: string; cliente?: string; abrir?: string }>;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function todayInSaoPaulo(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
}

function shiftDate(dateStr: string, days: number): string {
  const anchor = new Date(`${dateStr}T12:00:00Z`);
  anchor.setUTCDate(anchor.getUTCDate() + days);
  return anchor.toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
}

function firstOfMonth(dateStr: string): string {
  return `${dateStr.slice(0, 7)}-01`;
}

/** Desloca `dateStr` (dia 1 de um mês) por `months` meses — sempre devolve
 *  o dia 1 do mês resultante, pra não ter que lidar com meses de tamanhos
 *  diferentes (a visão mensal só usa isso como âncora, nunca como data de
 *  agendamento de verdade). */
function shiftMonth(dateStr: string, months: number): string {
  const [year, month] = dateStr.split('-').map(Number);
  const anchor = new Date(Date.UTC(year, month - 1 + months, 1));
  return `${anchor.getUTCFullYear()}-${String(anchor.getUTCMonth() + 1).padStart(2, '0')}-01`;
}

/** As 42 datas da grade mensal (6 semanas completas, domingo a sábado),
 *  incluindo os dias de borda dos meses vizinhos. */
function getMonthGridDays(monthDateStr: string): string[] {
  const start = firstOfMonth(monthDateStr);
  const startWeekday = getWeekdayForDate(start);
  const gridStart = shiftDate(start, -startWeekday);
  return Array.from({ length: 42 }, (_, i) => shiftDate(gridStart, i));
}

/** Versão curta (sem dia da semana) pro subtítulo do banner gradiente —
 *  "14 de setembro de 2026", igual ao layout de referência. O dia da semana
 *  por extenso já aparece no cabeçalho da própria grade, logo abaixo. */
function formatShortDateLabel(dateStr: string): string {
  return new Date(`${dateStr}T12:00:00Z`).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    timeZone: 'America/Sao_Paulo',
  });
}

/** Dia da semana por extenso, capitalizado ("Terça-feira") — usado como
 *  título do banner na visão Dia, no lugar de repetir "Agenda" (já escrito
 *  na barra de título logo acima). */
function formatWeekdayLabel(dateStr: string): string {
  const label = new Date(`${dateStr}T12:00:00Z`).toLocaleDateString('pt-BR', {
    weekday: 'long',
    timeZone: 'America/Sao_Paulo',
  });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function formatMonthLabel(dateStr: string): string {
  const label = new Date(`${dateStr}T12:00:00Z`).toLocaleDateString('pt-BR', {
    month: 'long',
    year: 'numeric',
    timeZone: 'America/Sao_Paulo',
  });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export default async function AgendaPage({ params, searchParams }: AgendaPageProps) {
  const { slug } = await params;
  const { date, view: viewParam, cliente, abrir } = await searchParams;
  // O layout mostra "link inválido" sem sessão, mas a página roda mesmo
  // assim e os agendamentos iam no HTML — sem sessão não lê nada.
  if (!(await isProfessionalRequestAuthorized(slug))) return null;
  const order = await getStudioForProfessionalApp(slug);

  if (!order) notFound();
  // Prévia não tem Agenda (sem navegação entre abas, ver layout.tsx).
  if (order.plan_status === 'preview') redirect(`/app/${slug}/inicio`);

  // Agenda liberada para quem tem acesso pago em dia. Sem acesso (venceu), a
  // tela continua montada, só desfocada/travada — os agendamentos não somem.
  // A pausa da agenda (`agenda_paused`) só afeta o catálogo público.
  const bookingEnabled = order.has_paid_access;

  const view: 'dia' | 'mes' = viewParam === 'mes' ? 'mes' : 'dia';
  const rawDate = date && DATE_RE.test(date) ? date : todayInSaoPaulo();
  // Na visão mensal a data selecionada é sempre o dia 1 do mês exibido — só
  // serve de âncora pra grade e pra navegação de mês anterior/seguinte, não
  // é uma data de agendamento de verdade (isso os formulários resolvem com
  // `todayStr` como padrão nesse modo, ver AgendaClient).
  const selectedDate = view === 'mes' ? firstOfMonth(rawDate) : rawDate;
  const todayStr = todayInSaoPaulo();
  const monthDays = view === 'mes' ? getMonthGridDays(selectedDate) : [];

  // Uma única rodada com todas as 6 consultas em paralelo — antes eram 2
  // rodadas sequenciais (a segunda esperava a primeira terminar) sem
  // nenhuma dependência real entre elas (nenhuma usa o resultado da
  // outra, só `order.id`/`selectedDate`/`view`, já conhecidos aqui). Cada
  // rodada a mais custa uma ida-e-volta inteira ao banco — sensível com
  // Vercel (Virgínia) e Supabase (São Paulo) em regiões diferentes.
  const [pendingAppointments, services, businessHours, scheduleBlocks, dayAppointments, monthAppointments, prefillClient] =
    await Promise.all([
      getPendingAppointments(order.id),
      getManualBookingServices(order.id),
      getBusinessHours(order.id),
      getScheduleBlocks(order.id),
      // Com os cancelados: a visão do dia lista à parte quem cancelou (F6.1).
      view === 'dia' ? getAppointmentsForDay(order.id, selectedDate, { includeCanceled: true }) : Promise.resolve([]),
      view === 'mes' ? getAppointmentsForRange(order.id, monthDays[0], shiftDate(monthDays[41], 1)) : Promise.resolve([]),
      // Atalho "Agendar" do perfil da cliente (F7.5): `?cliente=<id>` abre o
      // agendamento manual com ela escolhida (só cliente desse estúdio).
      cliente ? getStudioClient(order.id, cliente) : Promise.resolve(null),
    ]);

  // Resumo da ficha de quem aparece na tela (F8.4) — depende dos
  // agendamentos acima, por isso numa segunda rodada (uma consulta só).
  // Ficha é do Pro (parte 2): sem ele, nem lê.
  const sheetHighlights = order.has_pro
    ? await getSheetHighlights(
        order.id,
        [...pendingAppointments, ...dayAppointments, ...monthAppointments].map((a) => a.client_id)
      )
    : {};
  // Cartão fidelidade (Pro, parte 2 H): só com ele ligado.
  const loyaltyCards = loyaltyActive(order.loyalty, order.has_pro)
    ? await getLoyaltyCards(order.id, order.loyalty, [...pendingAppointments, ...dayAppointments, ...monthAppointments].map((a) => a.client_id))
    : null;

  const prevHref =
    view === 'mes'
      ? `/app/${slug}/agenda?view=mes&date=${shiftMonth(selectedDate, -1)}`
      : `/app/${slug}/agenda?date=${shiftDate(selectedDate, -1)}`;
  const nextHref =
    view === 'mes'
      ? `/app/${slug}/agenda?view=mes&date=${shiftMonth(selectedDate, 1)}`
      : `/app/${slug}/agenda?date=${shiftDate(selectedDate, 1)}`;
  const todayHref = view === 'mes' ? `/app/${slug}/agenda?view=mes` : `/app/${slug}/agenda`;
  // Visão Mês: sem "Agenda" (redundante com a barra de título) nem subtítulo
  // — só o mês/ano, maior, no lugar do título. Visão Dia inalterada (dia da
  // semana + data completa embaixo).
  const headerTitle = view === 'mes' ? formatMonthLabel(selectedDate) : formatWeekdayLabel(selectedDate);
  // Hoje/Amanhã/Ontem no subtítulo — o botão "Hoje" não diz em que dia ela
  // está (só leva pra hoje), então o título precisa dizer. Data curta (sem
  // ano) nesses casos pra caber ao lado dos botões de navegação.
  const relativeTag = selectedDate === todayStr ? 'Hoje' : selectedDate === shiftDate(todayStr, 1) ? 'Amanhã' : selectedDate === shiftDate(todayStr, -1) ? 'Ontem' : null;
  const headerSubtitle =
    view === 'mes'
      ? null
      : relativeTag
        ? `${relativeTag} · ${new Date(`${selectedDate}T12:00:00Z`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', timeZone: 'America/Sao_Paulo' })}`
        : formatShortDateLabel(selectedDate);
  // Já está em hoje (ou no mês atual, na visão Mês): o botão "Hoje" não tem
  // pra onde levar — fica esmaecido; em qualquer outro dia ganha destaque.
  const isAtToday = view === 'mes' ? selectedDate === firstOfMonth(todayStr) : selectedDate === todayStr;

  return (
    <>
      <PageTitleBar title="Agenda" icon={<Calendar className="w-5 h-5 text-ink-soft" />} slug={slug} />
      {bookingEnabled && <MarkAgendaVisited slug={slug} />}
      <main className={`relative max-w-md mx-auto px-5 pt-6 pb-6 flex flex-col gap-5 ${view === 'mes' ? '[@media(orientation:landscape)_and_(max-height:600px)]:max-w-4xl' : ''}`}>
      <div className={bookingEnabled ? 'flex flex-col gap-5' : 'flex flex-col gap-5 pointer-events-none select-none blur-sm opacity-60'}>
        <GradientHeader showSparkles={false}>
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h1 className="font-serif-pro font-bold text-2xl leading-tight">{headerTitle}</h1>
              {headerSubtitle && <p className="text-[15px] text-white/80 mt-0.5 truncate">{headerSubtitle}</p>}
            </div>
            <div data-tour="agenda-date-nav" className="flex items-center bg-white/15 backdrop-blur-sm rounded-lg p-0.5 border border-white/20 shrink-0">
              <Link
                href={prevHref}
                className="p-2 hover:bg-white/20 rounded-md transition-colors text-white/80 hover:text-white"
              >
                <ChevronLeft className="w-4 h-4" />
              </Link>
              <Link
                href={todayHref}
                aria-current={isAtToday ? 'date' : undefined}
                className={`px-3 py-1.5 text-sm font-semibold rounded-md transition-colors ${
                  isAtToday ? 'text-white/50' : 'bg-white text-rose-700 shadow-sm hover:bg-rose-50'
                }`}
              >
                Hoje
              </Link>
              <Link
                href={nextHref}
                className="p-2 hover:bg-white/20 rounded-md transition-colors text-white/80 hover:text-white"
              >
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </GradientHeader>

        <AgendaClient
          slug={slug}
          view={view}
          selectedDate={selectedDate}
          todayStr={todayStr}
          pendingAppointments={pendingAppointments}
          dayAppointments={dayAppointments}
          monthDays={monthDays}
          monthAppointments={monthAppointments}
          services={services}
          businessHours={businessHours}
          scheduleBlocks={scheduleBlocks}
          bookingEnabled={bookingEnabled}
          prefillClient={prefillClient}
          // Ações rápidas do Início (F9.1): `?abrir=novo` ou `?abrir=trancar`.
          openForm={abrir === 'novo' || abrir === 'trancar' ? abrir : undefined}
          sheetHighlights={sheetHighlights}
          hasPro={order.has_pro}
          loyalty={loyaltyCards ? { reward: order.loyalty.reward, cards: loyaltyCards } : null}
        />
      </div>
      </main>
    </>
  );
}
