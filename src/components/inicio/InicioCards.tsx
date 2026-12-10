import React from 'react';
import Link from 'next/link';
import { CalendarDays, ChevronDown, ChevronRight } from 'lucide-react';
import type { AgendaAppointment } from '@/lib/scheduling/agenda-service';
import { dayTag, shortDuration, type DayTagTone } from '@/lib/dashboard/inicio-numbers';

const TZ = 'America/Sao_Paulo';

const timeLabel = (iso: string) =>
  new Date(iso).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: TZ,
  });

const TAG_TONES: Record<DayTagTone, string> = {
  green: 'bg-green-100 text-green-800',
  amber: 'bg-amber-100 text-amber-800',
  rose: 'bg-rose-100 text-rose-700',
  gray: 'bg-neutral-100 text-neutral-600',
};

/** Agenda de hoje (F9.1): os horários do dia, na ordem. Desde 2026-12-10
 *  fica no topo do Início, no lugar do card de pendentes, e sempre começa
 *  fechada (só o título e a quantidade): ela toca para abrir. `<details>`
 *  abre e fecha sem JavaScript; ao voltar para a tela, começa fechada de novo.
 *  Faixa de cima no rosa do card "Visualizar catálogo" (contraste com o
 *  fundo cinza); a lista aberta fica em fundo branco, para ler bem. */
export const TodayAgendaCard: React.FC<{
  slug: string;
  appointments: AgendaAppointment[];
}> = ({ slug, appointments }) => (
  <details className="group bg-gradient-to-br from-rose-600 to-rose-700 rounded-2xl shadow-sm shadow-rose-600/20 overflow-hidden">
    <summary className="flex items-center gap-2 px-4 py-4 cursor-pointer select-none list-none [&::-webkit-details-marker]:hidden text-white active:bg-white/10">
      <CalendarDays className="w-4 h-4" />
      <h2 className="font-serif-pro font-bold text-[17px]">Agenda de hoje</h2>
      <span className="ml-1 text-[13px] font-bold px-2 py-0.5 rounded-full bg-white/20 text-white">{appointments.length}</span>
      <ChevronDown className="w-5 h-5 text-white/70 ml-auto transition-transform group-open:rotate-180" />
    </summary>
    <div className="bg-surface">
      {appointments.length === 0 ? (
        <p className="px-4 py-4 text-[15px] text-ink-soft">Nada marcado para hoje.</p>
      ) : (
        <ul>
          {appointments.map((a) => {
            const tag = dayTag(a.status);
            return (
              <li key={a.id} className="border-t border-linen first:border-t-0">
                <Link href={`/app/${slug}/agenda`} className="flex items-center gap-3 px-4 py-3 active:bg-rose-50/60">
                  <span className="font-bold text-rose-700 w-12 shrink-0">{timeLabel(a.starts_at)}</span>
                  <span className="flex-1 min-w-0">
                    <span className="block font-semibold text-ink truncate">{a.client_name}</span>
                    <span className="block text-[14px] text-ink-soft truncate">
                      {a.service_title} · {shortDuration(a.duration_minutes)}
                    </span>
                  </span>
                  <span className={`shrink-0 text-[12px] font-bold px-2 py-1 rounded-full ${TAG_TONES[tag.tone]}`}>{tag.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      <Link
        href={`/app/${slug}/agenda`}
        className="flex items-center justify-center gap-1 border-t border-linen px-4 py-3 text-[15px] font-bold text-rose-600"
      >
        Ver agenda <ChevronRight className="w-4 h-4" />
      </Link>
    </div>
  </details>
);
