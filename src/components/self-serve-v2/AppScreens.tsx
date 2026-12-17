'use client';

import React from 'react';
import {
  CalendarClock,
  Check,
  MessageCircle,
  Search,
  UserPlus,
  UserRound,
  X,
  Calendar,
  CalendarCheck,
  CalendarPlus,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Home,
  Lock,
  Pencil,
  Settings,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { PageTitleBarSkeleton } from '@/components/app-shell/PageTitleBarSkeleton';
import { GradientHeader } from '@/components/app-shell/GradientHeader';
import { DayTimeline } from '@/components/agenda/DayTimeline';
import { SuccessModal } from '@/components/agenda/SuccessModal';
import { ClientHistoryList, ClientHistorySummaryCard } from '@/components/clients/ClientHistory';
import { StatCard } from '@/components/app-shell/StatCard';
import { TodayAgendaCard } from '@/components/inicio/InicioCards';
import { getWeekdayForDate } from '@/lib/scheduling/availability';
import { splitHistory, summarizeHistory, type HistoryAppointment } from '@/lib/clients/client-history';
import { matchesClientQuery, visitsLabel, type ClientListItem } from '@/lib/clients/client-list';
import type { AgendaAppointment } from '@/lib/scheduling/agenda-service';
import { durationToLabel, formatBRL } from '@/lib/service-format';
import { formatPhoneBR } from '@/lib/format';
import type { BusinessHoursConfigRow, ScheduleBlockConfigRow } from '@/lib/scheduling/config-service';

/** Telas REAIS do app da profissional para a seção "app só seu" da landing de
 *  teste (`/lash-nova`, 2026-12-15). Os componentes de conteúdo são os
 *  mesmos do app (`DayTimeline`, `ClientHistory*`,
 *  `StatCard`, `TodayAgendaCard`, `GradientHeader`, `PageTitleBarSkeleton`) e os
 *  números saem das mesmas funções puras (`summarizeHistory`); só os
 *  DADOS são de exemplo, montados em volta da data de hoje.
 *
 *  O que não dá para usar direto (depende de rota, roteador ou banco) é cópia
 *  estática da marcação de verdade: a barra de ações e o aviso de pendentes
 *  (`AgendaClient`), o nome da cliente (`ClientProfileClient`, SEM a ficha:
 *  a landing nunca mostra nada de saúde) e a barra de baixo (`BottomNav`,
 *  que no app é fixa na tela). Se o app mudar, atualizar aqui também.
 *
 *  Só para ver: o contêiner na landing tira o toque (`pointer-events`). */

const TZ = 'America/Sao_Paulo';
const SLUG = 'demo';
const noop = () => {};

function todayInSaoPaulo(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: TZ });
}

function shiftDate(dateStr: string, days: number): string {
  const anchor = new Date(`${dateStr}T12:00:00Z`);
  anchor.setUTCDate(anchor.getUTCDate() + days);
  return anchor.toLocaleDateString('en-CA', { timeZone: TZ });
}

function capitalize(label: string): string {
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function weekdayLabel(dateStr: string): string {
  return capitalize(new Date(`${dateStr}T12:00:00Z`).toLocaleDateString('pt-BR', { weekday: 'long', timeZone: TZ }));
}

/** "Hoje · 15 de dezembro", como o subtítulo da visão Dia. */
function todaySubtitle(dateStr: string): string {
  return `Hoje · ${new Date(`${dateStr}T12:00:00Z`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', timeZone: TZ })}`;
}

// Expediente de exemplo: todos os dias das 9h às 19h, menos domingo.
// Hoje sempre aberto, para a visão Dia.
function businessHoursFor(today: string): BusinessHoursConfigRow[] {
  const todayWeekday = getWeekdayForDate(today);
  return [0, 1, 2, 3, 4, 5, 6]
    .filter((d) => d !== 0 || todayWeekday === 0)
    .map((weekday) => ({ weekday, start_time: '09:00:00', end_time: '19:00:00' }));
}

interface DemoAppt {
  date: string;
  time: string;
  minutes: number;
  service: string;
  price: number;
  client: string;
  status: AgendaAppointment['status'];
}

function toAgenda(a: DemoAppt, i: number): AgendaAppointment {
  const starts = new Date(`${a.date}T${a.time}:00-03:00`);
  const ends = new Date(starts.getTime() + a.minutes * 60000);
  return {
    id: `demo-${i}`,
    service_title: a.service,
    items: [{ title: a.service, duration_minutes: a.minutes, price: a.price }],
    duration_minutes: a.minutes,
    price_snapshot: `R$ ${a.price}`,
    total_price: a.price,
    amount_received: null,
    client_id: `cliente-${i}`,
    client_name: a.client,
    client_whatsapp: '5511999999999',
    client_notes: null,
    notes: null,
    starts_at: starts.toISOString(),
    ends_at: ends.toISOString(),
    status: a.status,
    origin: 'catalog',
    canceled_by: null,
    canceled_at: null,
    cancel_reason: null,
    manage_token: `demo-${i}`,
  };
}

/** Barra de ações da Agenda (cópia estática de `AgendaClient`). */
function AgendaActions({ view, lockTap = false }: { view: 'Dia' | 'Mês'; lockTap?: boolean }) {
  const btn =
    'flex-1 flex items-center justify-center gap-1.5 px-3 py-3 bg-rose-600 text-white rounded-full text-[15px] font-bold shadow-sm';
  return (
    <div className="flex items-center gap-2">
      <span className={btn}>
        <CalendarPlus className="w-4 h-4" /> Novo
      </span>
      <span className={btn} data-lock-btn={lockTap || undefined}>
        <Lock className="w-4 h-4" /> Trancar
        {lockTap && <span className="lpv2-tap" />}
      </span>
      <span className={btn}>
        {view}
        <ChevronDown className="w-3.5 h-3.5" />
      </span>
    </div>
  );
}

/** Aviso de pendentes da Agenda (cópia estática de `AgendaClient`). */
function PendingNotice({ count }: { count: number }) {
  return (
    <div className="bg-[#FFF8EC] border border-[#F3E6CE] rounded-[14px] overflow-hidden">
      <div className="w-full flex items-center gap-2.5 px-3.5 py-3 text-left">
        <span className="w-2 h-2 rounded-full bg-[#D79A2B] shrink-0" />
        <span className="flex-1 text-sm text-[#6B5528]">
          {count === 0 ? 'Nenhum aguardando confirmação' : `${count} aguardando confirmação`}
        </span>
        <span className="text-sm font-semibold text-[#8A6410]">Ver</span>
      </div>
    </div>
  );
}

/** Cabeçalho rosa da Agenda (marcação de `agenda/page.tsx`). */
function AgendaHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <GradientHeader showSparkles={false}>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-serif-pro font-bold text-2xl leading-tight">{title}</h1>
          {subtitle && <p className="text-[15px] text-white/80 mt-0.5 truncate">{subtitle}</p>}
        </div>
        <div className="flex items-center bg-white/15 backdrop-blur-sm rounded-lg p-0.5 border border-white/20 shrink-0">
          <span className="p-2 text-white/80">
            <ChevronLeft className="w-4 h-4" />
          </span>
          <span className="px-3 py-1.5 text-sm font-semibold rounded-md text-white/50">Hoje</span>
          <span className="p-2 text-white/80">
            <ChevronRight className="w-4 h-4" />
          </span>
        </div>
      </div>
    </GradientHeader>
  );
}

type NavKey = 'inicio' | 'clientes' | 'agenda' | 'catalogo' | 'config' | null;

/** Barra de baixo (cópia estática de `BottomNav`; aqui presa ao pé da tela
 *  do celular em vez de fixa na janela). */
function StaticBottomNav({ active }: { active: NavKey }) {
  const tab = (key: NavKey, label: string, Icon: typeof Home) => (
    <span
      key={label}
      className={`flex-1 flex flex-col items-center justify-center gap-1.5 text-[13px] font-semibold ${
        active === key ? 'text-rose-600' : 'text-ink-faint'
      }`}
    >
      <Icon className="w-6 h-6" strokeWidth={active === key ? 2.5 : 1.75} />
      {label}
    </span>
  );
  return (
    <nav className="absolute bottom-0 left-0 right-0 z-40 bg-surface border-t border-linen">
      <div className="max-w-md mx-auto relative flex items-stretch h-[68px]">
        <div className="flex-1 flex">
          {tab('inicio', 'Início', Home)}
          {tab('clientes', 'Clientes', Users)}
        </div>
        <div className="w-20 shrink-0" aria-hidden="true" />
        <div className="flex-1 flex">
          {tab('catalogo', 'Catálogo', Pencil)}
          {tab('config', 'Config', Settings)}
        </div>
        <span
          className={`absolute left-1/2 -translate-x-1/2 -top-6 w-16 h-16 rounded-full flex items-center justify-center text-white shadow-lg shadow-rose-600/30 border-4 border-surface ${
            active === 'agenda' ? 'bg-rose-700' : 'bg-rose-600'
          }`}
        >
          <CalendarCheck className="w-7 h-7" />
        </span>
      </div>
    </nav>
  );
}

/** Casca de uma tela do app (mesmas classes do layout `app/app/[slug]`). */
function Shell({
  title,
  icon,
  nav,
  overlay,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  nav: NavKey;
  /** Por cima da tela inteira, barra de baixo inclusive (a folha de baixo). */
  overlay?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="pro-app-shell lpv2-app-screen bg-cream text-ink font-body-pro">
      <PageTitleBarSkeleton title={title} icon={icon} />
      <main className="relative max-w-md mx-auto px-5 pt-6 pb-24 flex flex-col gap-5">{children}</main>
      <StaticBottomNav active={nav} />
      {overlay}
    </div>
  );
}

/** Aviso do celular (o texto é o do push real, `api/scheduling/book`). */
function PushNotice({ appt }: { appt: AgendaAppointment }) {
  const starts = new Date(appt.starts_at);
  const weekday = starts.toLocaleDateString('pt-BR', { weekday: 'short', timeZone: TZ }).replace('.', '');
  const dayMonth = starts.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', timeZone: TZ });
  const time = starts.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: TZ });
  return (
    <div className="lpv2-appt-notif absolute left-3 right-3 top-[58px] z-50 rounded-[22px] bg-white/95 shadow-xl px-3.5 py-3 flex gap-3 items-start">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icon-192.png" alt="" width={38} height={38} className="w-[38px] h-[38px] rounded-[10px] shrink-0" />
      <div className="min-w-0 flex-1">
        <div className="flex justify-between text-[12px] text-ink-faint">
          <span className="font-semibold uppercase tracking-wide">LashAgenda</span>
          <span>agora</span>
        </div>
        <p className="text-[15px] font-semibold text-ink leading-snug">⏳ Novo agendamento para confirmar</p>
        <p className="text-[14px] text-ink-soft leading-snug">
          {appt.client_name} · {appt.service_title} · {weekday}, {dayMonth} às {time}
        </p>
      </div>
      <span className="lpv2-tap lpv2-tap-dark" />
    </div>
  );
}

/** Linhas do "Agendamento Confirmado!" (mesmas de `buildSuccessSummary`). */
function successRows(appt: AgendaAppointment) {
  return [
    { label: 'Cliente', value: appt.client_name },
    { label: 'Procedimento(s)', value: appt.service_title },
    {
      label: 'Data',
      value: new Date(appt.starts_at).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric', timeZone: TZ }),
    },
    { label: 'Horário', value: new Date(appt.starts_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: TZ }) },
  ];
}

/** Detalhe do agendamento pendente (cópia estática de
 *  `AppointmentDetailSheet`; lá é `fixed` na janela, aqui `absolute` dentro
 *  do celular). Sem o atalho da ficha: a landing nunca mostra a ficha. */
function ApptSheet({ appt }: { appt: AgendaAppointment }) {
  const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: TZ });
  const dateLabel = new Date(appt.starts_at).toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', timeZone: TZ });
  const item = appt.items[0];
  return (
    <div className="absolute inset-0 z-40 flex items-end justify-center">
      <div className="lpv2-appt-dim absolute inset-0 bg-black/40" />
      <div className="lpv2-appt-sheet relative w-full max-w-md bg-surface rounded-t-3xl p-6 pb-8 shadow-2xl">
        <span className="absolute top-4 right-4 w-8 h-8 rounded-full bg-linen text-ink-soft flex items-center justify-center">
          <X className="w-4 h-4" />
        </span>
        <span className="inline-block px-2.5 py-1 rounded-full text-[13px] font-bold uppercase tracking-wide mb-3 bg-amber-200 text-amber-900">
          Aguardando
        </span>
        <h3 className="font-serif-pro text-xl font-bold text-ink mb-1">{appt.client_name}</h3>
        <p className="text-[15px] text-ink-soft">
          <span className="capitalize">{dateLabel}</span> · {fmtTime(appt.starts_at)} às {fmtTime(appt.ends_at)}
        </p>
        <p className="text-[13px] text-ink-faint mb-4">Agendado pela cliente no catálogo</p>
        <div className="rounded-xl bg-cream px-4 py-2 mb-3">
          <div className="flex items-baseline justify-between gap-3 py-2">
            <div className="min-w-0">
              <p className="text-[15px] font-semibold text-ink">{item.title}</p>
              <p className="text-[13px] text-ink-faint">{durationToLabel(item.duration_minutes)}</p>
            </div>
            <p className="text-[15px] text-ink-soft shrink-0">{formatBRL(item.price ?? 0)}</p>
          </div>
        </div>
        <div className="flex flex-col gap-2 mb-5">
          <span className="h-11 rounded-xl border border-linen bg-surface text-ink text-[15px] font-bold flex items-center justify-center gap-2">
            <MessageCircle className="w-4 h-4 text-emerald-600" /> WhatsApp · {formatPhoneBR(appt.client_whatsapp.replace(/^55/, ''))}
          </span>
          <span className="h-11 rounded-xl border border-linen bg-surface text-ink text-[15px] font-bold flex items-center justify-center gap-2">
            <UserRound className="w-4 h-4 text-ink-soft" /> Ver cliente
          </span>
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex gap-2">
            <span className="lpv2-appt-approve relative flex-1 h-11 rounded-xl bg-emerald-600 text-white text-[15px] font-bold flex items-center justify-center gap-1.5">
              <Check className="w-4 h-4" /> Aprovar
              <span className="lpv2-tap" />
            </span>
            <span className="flex-1 h-11 rounded-xl border border-red-300 text-red-600 text-[15px] font-bold flex items-center justify-center">
              Recusar
            </span>
          </div>
          <span className="w-full h-10 rounded-xl border border-linen text-ink-soft text-sm font-bold flex items-center justify-center gap-1.5">
            <CalendarClock className="w-4 h-4" /> Remarcar
          </span>
        </div>
      </div>
    </div>
  );
}

/** Agenda: chega o aviso de um agendamento novo → toque no aviso abre o
 *  detalhe → toque em Aprovar → "Agendamento Confirmado!" (o `SuccessModal`
 *  real, com as mesmas linhas de `AgendaClient`) → toque em "Concluir e
 *  Fechar" → o cartão da Mariana passa de "a confirmar" para confirmado e o
 *  aviso amarelo zera. Cena de ~9 s (CSS da landing);
 *  sem animação fica só o resultado. A Mariana é o ÚLTIMO horário do dia de
 *  propósito: o cartão confirmado é mais alto que o pendente, e nada abaixo
 *  dele precisa se mexer na troca. */
function AgendaDayScreen({ today }: { today: string }) {
  const base: DemoAppt[] = [
    { date: today, time: '09:00', minutes: 120, service: 'Fio a fio clássico', price: 150, client: 'Ana Paula', status: 'confirmed' },
    { date: today, time: '11:00', minutes: 90, service: 'Manutenção volume brasileiro', price: 90, client: 'Juliana Reis', status: 'confirmed' },
  ];
  const mariana: DemoAppt = { date: today, time: '15:00', minutes: 120, service: 'Volume russo', price: 180, client: 'Mariana Souza', status: 'pending' };
  const before = [...base, mariana].map(toAgenda);
  const after = [...base, { ...mariana, status: 'confirmed' as const }].map(toAgenda);
  const hours = businessHoursFor(today).map((h) => ({ ...h, end_time: '17:00:00' }));
  const timeline = (appointments: AgendaAppointment[]) => (
    <DayTimeline
      dateStr={today}
      todayStr={today}
      appointments={appointments}
      businessHours={hours}
      scheduleBlocks={[]}
      onSlotClick={noop}
      onBlockClick={noop}
      onAppointmentClick={noop}
      onApprove={noop}
    />
  );
  return (
    <Shell
      title="Agenda"
      icon={<Calendar className="w-5 h-5 text-ink-soft" />}
      nav="agenda"
      overlay={
        <>
          <ApptSheet appt={before[2]} />
          <div className="lpv2-appt-success">
            <SuccessModal title="Agendamento Confirmado!" rows={successRows(before[2])} onClose={noop} />
          </div>
          <PushNotice appt={before[2]} />
        </>
      }
    >
      <AgendaHeader title={weekdayLabel(today)} subtitle={todaySubtitle(today)} />
      <div className="flex flex-col gap-4">
        <AgendaActions view="Dia" />
        <div className="lpv2-swap">
          <div className="lpv2-appt-before">
            <PendingNotice count={1} />
          </div>
          <div className="lpv2-appt-after">
            <PendingNotice count={0} />
          </div>
        </div>
        <div className="lpv2-swap">
          <div className="lpv2-appt-before">{timeline(before)}</div>
          <div className="lpv2-appt-after lpv2-appt-result">{timeline(after)}</div>
        </div>
      </div>
    </Shell>
  );
}

/** Lista de clientes (cópia estática de `ClientsClient`, SEM os filtros da
 *  ficha: "Com atenção" vem da parte de saúde, que a landing nunca mostra). */
function ClientRows({ clients, tap = false }: { clients: ClientListItem[]; tap?: boolean }) {
  return (
    <ul className="rounded-2xl bg-surface border border-linen divide-y divide-linen overflow-hidden">
      {clients.map((c, i) => (
        <li key={c.id} className="flex items-center gap-3 pr-4">
          <div className="relative flex items-center gap-3 min-w-0 flex-1 pl-4 py-3">
            <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-700 font-bold flex items-center justify-center shrink-0">
              {c.name.charAt(0)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-bold text-ink truncate">{c.name}</p>
              <p className="text-sm text-ink-soft truncate">{visitsLabel(c.visits, c.lastVisit)}</p>
            </div>
            {tap && i === 0 && <span className="lpv2-tap lpv2-tap-dark lpv2-cli-tap" />}
          </div>
          <span className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <MessageCircle className="w-5 h-5" />
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Clientes: lista → "Mar" digitado na busca → a lista filtra → toque na
 *  Mariana → o perfil dela entra da direita (como a navegação do app) e o
 *  resumo acende. Cena de ~6 s (CSS da landing); sem animação fica só o
 *  perfil (o resultado). O perfil é o de `ClientProfileClient` SEM a ficha. */
function ClientScreen({ today }: { today: string }) {
  const now = new Date();
  const visit = (daysFromToday: number, service: string, price: number, status: string): HistoryAppointment => ({
    id: `h-${daysFromToday}`,
    starts_at: new Date(`${shiftDate(today, daysFromToday)}T10:00:00-03:00`).toISOString(),
    status,
    origin: 'catalog',
    total_price: price,
    amount_received: status === 'completed' ? price : null,
    canceled_by: null,
    cancel_reason: null,
    notes: null,
    services: [service],
  });
  const rows = [
    visit(12, 'Manutenção volume brasileiro', 90, 'confirmed'),
    visit(-18, 'Manutenção volume brasileiro', 90, 'completed'),
    visit(-39, 'Manutenção volume brasileiro', 90, 'completed'),
    visit(-60, 'Volume brasileiro', 150, 'completed'),
    visit(-95, 'Fio a fio clássico', 130, 'completed'),
  ];
  const { upcoming, past } = splitHistory(rows, now);
  const lastVisit = (days: number) => new Date(`${shiftDate(today, -days)}T10:00:00-03:00`).toISOString();
  const clients: ClientListItem[] = [
    { id: 'c1', name: 'Ana Paula Ribeiro', whatsapp: '11999990001', visits: 7, lastVisit: lastVisit(9) },
    { id: 'c2', name: 'Bruna Alves', whatsapp: '11999990002', visits: 3, lastVisit: lastVisit(22) },
    { id: 'c3', name: 'Camila Duarte', whatsapp: '11999990003', visits: 5, lastVisit: lastVisit(4) },
    { id: 'c4', name: 'Juliana Reis', whatsapp: '11999990004', visits: 9, lastVisit: lastVisit(15) },
    { id: 'c5', name: 'Larissa Mendes', whatsapp: '11999990005', visits: 2, lastVisit: lastVisit(40) },
    { id: 'c6', name: 'Mariana Souza', whatsapp: '11999990006', visits: 4, lastVisit: lastVisit(18) },
    { id: 'c7', name: 'Marcela Lima', whatsapp: '11999990007', visits: 1, lastVisit: lastVisit(31) },
    { id: 'c8', name: 'Patrícia Gomes', whatsapp: '11999990008', visits: 6, lastVisit: lastVisit(12) },
  ];
  const found = clients.filter((c) => matchesClientQuery(c, 'Mar'));
  return (
    <Shell title="Clientes" icon={<Users className="w-5 h-5 text-ink-soft" />} nav="clientes">
      <div className="lpv2-swap">
        {/* A lista (o "antes"). */}
        <div className="lpv2-cli-list flex flex-col gap-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h1 className="font-serif-pro font-bold text-2xl text-ink leading-tight">Suas clientes</h1>
              <p className="text-[15px] text-ink-soft">48 clientes</p>
            </div>
            <span className="h-11 px-4 rounded-xl bg-rose-600 text-white text-[15px] font-bold flex items-center gap-2 shrink-0">
              <UserPlus className="w-4 h-4" /> Nova cliente
            </span>
          </div>
          <div className="relative h-12 rounded-xl border border-linen bg-surface pl-10 pr-4 text-[16px] flex items-center">
            <Search className="w-4 h-4 text-ink-faint absolute left-3.5 top-1/2 -translate-y-1/2" />
            <span className="lpv2-cli-placeholder absolute left-10 text-ink-faint">Buscar por nome ou WhatsApp</span>
            <span className="lpv2-cli-typed text-ink">Mar</span>
          </div>
          <div className="lpv2-swap">
            <div className="lpv2-cli-all">
              <ClientRows clients={clients} />
            </div>
            <div className="lpv2-cli-found self-start">
              <ClientRows clients={found} tap />
            </div>
          </div>
        </div>

        {/* O perfil (o "depois"; cópia de `ClientProfileClient`, sem a ficha). */}
        <div className="lpv2-cli-profile flex flex-col gap-5">
          <span className="self-start flex items-center gap-1 text-[15px] font-semibold text-ink-soft -ml-1">
            <ChevronLeft className="w-4 h-4" /> Clientes
          </span>
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-rose-100 text-rose-700 text-xl font-bold flex items-center justify-center shrink-0">M</div>
            <div className="min-w-0">
              <h1 className="font-serif-pro font-bold text-2xl text-ink leading-tight break-words">Mariana Souza</h1>
              <p className="text-sm text-ink-soft">
                Chegou pelo catálogo em {new Date(`${shiftDate(today, -95)}T12:00:00Z`).toLocaleDateString('pt-BR', { timeZone: TZ })}
              </p>
            </div>
          </div>
          <div className="lpv2-cli-summary">
            <ClientHistorySummaryCard summary={summarizeHistory(rows, now)} />
          </div>
          <ClientHistoryList slug={SLUG} clientId="demo" upcoming={upcoming} past={past} nowIso={now.toISOString()} />
        </div>
      </div>
    </Shell>
  );
}

/** Faturamento (desde 2026-12-17, parte 2): o INÍCIO do plano básico — os
 *  quadrinhos "Faturado hoje" e "Faturado no mês". A tela de Relatórios
 *  (períodos, gráfico) virou do Pro e saiu da landing. Cena de 8 s (CSS da
 *  landing, 10e): chega o aviso "Atendimento concluído", os dois números
 *  sobem e os quadrinhos acendem. Sem animação, fica o resultado (o "depois").
 *  `TodayAgendaCard` e `StatCard` são os do app. */
function RevenueScreen({ today }: { today: string }) {
  const appts: DemoAppt[] = [
    { date: today, time: '09:00', minutes: 120, service: 'Fio a fio clássico', price: 130, client: 'Ana Paula', status: 'completed' },
    { date: today, time: '11:00', minutes: 60, service: 'Manutenção volume brasileiro', price: 90, client: 'Camila Duarte', status: 'completed' },
    { date: today, time: '14:00', minutes: 120, service: 'Volume russo', price: 180, client: 'Juliana Reis', status: 'completed' },
    { date: today, time: '16:30', minutes: 60, service: 'Lash lifting', price: 120, client: 'Mariana Souza', status: 'confirmed' },
  ];
  const swap = (before: number, after: number) => (
    <span className="lpv2-rev-num">
      <span className="lpv2-rev-old">{formatBRL(before)}</span>
      <span className="lpv2-rev-new">{formatBRL(after)}</span>
    </span>
  );
  return (
    <Shell title="Início" icon={<Home className="w-5 h-5 text-ink-soft" />} nav="inicio">
      <div className="lpv2-rev-toast absolute left-5 right-5 top-3 z-30 rounded-2xl bg-ink text-white px-4 py-3 shadow-xl flex items-center gap-3">
        <span className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center shrink-0">
          <Check className="w-4 h-4" />
        </span>
        <span className="flex-1 min-w-0 text-[14px] leading-tight">
          <b className="block">Atendimento concluído</b>
          Juliana Reis · {formatBRL(180)}
        </span>
      </div>
      <GradientHeader tone="light" className="pt-5 pb-5">
        <h1 className="font-serif-pro font-bold text-3xl">Boa tarde, Bruna!</h1>
        <p className="text-[15px] text-rose-800/70 mt-1.5 italic">Bem-vinda ao seu Studio! ✨</p>
      </GradientHeader>
      <TodayAgendaCard slug={SLUG} appointments={appts.map(toAgenda)} />
      <div className="grid grid-cols-2 gap-3">
        <div className="lpv2-rev-card">
          <StatCard icon={Wallet} label="Faturado hoje" value={swap(220, 400)} />
        </div>
        <div className="lpv2-rev-card">
          <StatCard icon={TrendingUp} label="Faturado no mês" value={swap(4580, 4760)} />
        </div>
      </div>
    </Shell>
  );
}

function tomorrowSubtitle(dateStr: string): string {
  return `Amanhã · ${new Date(`${dateStr}T12:00:00Z`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', timeZone: TZ })}`;
}

/** "Trancar horário" já preenchido (cópia estática de `BlockSlotForm`; lá é
 *  `fixed` na janela, aqui `absolute` dentro da tela do celular). */
function LockSheet({ date }: { date: string }) {
  const field = 'h-11 rounded-xl bg-surface border border-linen px-3 text-[15px] text-ink flex items-center';
  return (
    <div className="absolute inset-0 z-50 flex items-end justify-center">
      <div className="lpv2-lock-dim absolute inset-0 bg-black/40" />
      <div className="lpv2-lock-sheet relative w-full max-w-md bg-surface rounded-t-3xl p-6 pb-8 shadow-2xl flex flex-col gap-3">
        <span className="absolute top-4 right-4 w-8 h-8 rounded-full bg-linen text-ink-soft flex items-center justify-center">
          <X className="w-4 h-4" />
        </span>
        <p className="font-serif-pro font-bold text-lg text-ink pr-8">Trancar horário</p>
        <div className={field}>{new Date(`${date}T12:00:00Z`).toLocaleDateString('pt-BR', { timeZone: TZ })}</div>
        <div className="flex items-center gap-2 text-[15px] text-ink-soft">
          <span className="w-4 h-4 rounded-[3px] border border-ink-faint bg-white shrink-0" />
          Trancar o dia inteiro
        </div>
        <div className="flex gap-2">
          <div className={`flex-1 ${field}`}>12:00</div>
          <div className={`flex-1 ${field}`}>13:00</div>
        </div>
        <div className="relative h-12 rounded-xl bg-surface border border-linen px-3 text-base flex items-center">
          <span className="lpv2-lock-placeholder absolute left-3 text-ink-faint">Motivo (opcional)</span>
          <span className="lpv2-lock-typed text-ink">Almoço</span>
        </div>
        <div className="flex gap-2 mt-1">
          <span className="flex-1 h-11 rounded-xl bg-linen text-ink-soft text-[15px] font-bold flex items-center justify-center">
            Cancelar
          </span>
          <span className="lpv2-lock-submit relative flex-1 h-11 rounded-xl bg-rose-600 text-white text-[15px] font-bold flex items-center justify-center">
            Trancar
            <span className="lpv2-tap" />
          </span>
        </div>
      </div>
    </div>
  );
}

/** Folgas: o ATO de trancar, numa cena de ~8 s (o CSS da landing faz o
 *  movimento): toca em Trancar → o formulário sobe preenchido → toca em
 *  Trancar → no lugar do horário livre das 12h aparece "Trancado — Almoço".
 *  É a agenda de AMANHÃ: a de hoje esconde os livres que já passaram, e o
 *  das 12h poderia sumir dependendo da hora em que a pessoa vê a página.
 *  Sem animação, fica só o resultado (o "depois"). */
function LockScreen({ today }: { today: string }) {
  const day = shiftDate(today, 1);
  const appts: DemoAppt[] = [
    { date: day, time: '09:00', minutes: 120, service: 'Fio a fio clássico', price: 150, client: 'Ana Paula', status: 'confirmed' },
    { date: day, time: '11:00', minutes: 60, service: 'Lash lifting', price: 120, client: 'Camila Duarte', status: 'confirmed' },
    { date: day, time: '13:00', minutes: 90, service: 'Manutenção volume brasileiro', price: 90, client: 'Juliana Reis', status: 'confirmed' },
    { date: day, time: '14:30', minutes: 120, service: 'Volume russo', price: 180, client: 'Mariana Souza', status: 'confirmed' },
  ];
  const block: ScheduleBlockConfigRow = {
    id: 'almoco',
    start_date: day,
    end_date: day,
    all_day: false,
    start_time: '12:00:00',
    end_time: '13:00:00',
    reason: 'Almoço',
  };
  const allWeek = [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday, start_time: '09:00:00', end_time: '19:00:00' }));
  const timeline = (blocks: ScheduleBlockConfigRow[]) => (
    <DayTimeline
      dateStr={day}
      todayStr={today}
      appointments={appts.map(toAgenda)}
      businessHours={allWeek}
      scheduleBlocks={blocks}
      onSlotClick={noop}
      onBlockClick={noop}
      onAppointmentClick={noop}
      onApprove={noop}
    />
  );
  return (
    <Shell title="Agenda" icon={<Calendar className="w-5 h-5 text-ink-soft" />} nav="agenda" overlay={<LockSheet date={day} />}>
      <AgendaHeader title={weekdayLabel(day)} subtitle={tomorrowSubtitle(day)} />
      <div className="flex flex-col gap-4">
        <AgendaActions view="Dia" lockTap />
        <div className="lpv2-swap">
          <div className="lpv2-lock-before">{timeline([])}</div>
          <div className="lpv2-lock-after">{timeline([block])}</div>
        </div>
      </div>
    </Shell>
  );
}

/** As 4 telas, na ordem das abas da seção. */
export function AppScreens({ active }: { active: number }) {
  const today = todayInSaoPaulo();
  const screens = [AgendaDayScreen, ClientScreen, RevenueScreen, LockScreen];
  return (
    <>
      {screens.map((Screen, i) => (
        <div key={i} className="lpv2-screen" data-on={i === active || undefined}>
          <Screen today={today} />
        </div>
      ))}
    </>
  );
}
