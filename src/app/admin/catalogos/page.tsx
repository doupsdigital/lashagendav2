'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ChevronDown, ExternalLink, RefreshCw, Search, Smartphone, Pencil, MessageCircle, Trash2, Webhook } from 'lucide-react';
import { usesSubdomainRouting, PRODUCTION_DOMAIN } from '@/lib/public-url';
import { normalizeWhatsappBR } from '@/lib/format';
import { hasPaidAccess, hasProAccess, isAccessLapsed, isPreviewExpired, isTrialStudio } from '@/lib/studio-access';
import { trialDaysLeft, trialDaysLeftLabel } from '@/lib/trial-rules';
import { computePaidUntil, type CaktoProductKey } from '@/lib/cakto-rules';
import type { PlanStatus } from '@/types/studio';

/** Lista de estúdios do admin — versão enxuta para o modelo v2 (F2.2). O
 *  painel completo (números, busca de cliente, suporte) é a F12. */

interface AdminStudio {
  id: string;
  slug: string;
  owner_name: string;
  studio_name: string | null;
  whatsapp: string | null;
  billing_email: string | null;
  plan_status: PlanStatus;
  cakto_plan: 'mensal' | 'anual' | null;
  paid_until: string | null;
  manual_plan: boolean;
  /** Plano Pro (parte 2). */
  pro_until: string | null;
  manual_pro: boolean;
  disabled: boolean;
  agenda_paused: boolean;
  preview_expires_at: string | null;
  app_short_code: string | null;
  edit_token: string;
  created_at: string;
  acquisition_source: string | null;
  /** E-mail do login vinculado (Supabase Auth), quando há. */
  account_email: string | null;
}

type ListFilter = 'pagantes' | 'testes' | 'vencidos' | 'previas' | 'todos';

const FILTER_LABEL: Record<ListFilter, string> = { pagantes: 'Clientes', testes: 'Em teste', vencidos: 'Vencidos', previas: 'Prévias', todos: 'Todos' };

const SOURCE_LABEL: Record<string, string> = {
  lp_preview: 'Prévia da página de venda',
  cakto_sem_previa: 'Compra sem prévia',
  cakto_previa_nao_encontrada: 'Compra com prévia não encontrada',
};

/** Teste grátis, rodando ou acabado sem assinar. */
const isTrial = (s: AdminStudio) => isTrialStudio(s) && !s.manual_plan;

/** Pagou e venceu (sem liberação manual). */
const isLapsedPayer = (s: AdminStudio) => s.plan_status !== 'preview' && !isTrial(s) && !s.manual_plan && isAccessLapsed(s);

const STATUS_LABEL: Record<PlanStatus, string> = {
  preview: 'Prévia',
  trial: 'Teste grátis',
  active: 'Ativa',
  suspended: 'Renovação recusada',
  canceled: 'Cancelada',
};

function formatDate(iso: string | null, withYear = true) {
  if (!iso) return '-';
  return new Date(iso).toLocaleDateString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    ...(withYear ? { year: '2-digit' } : {}),
  });
}

function buildLinks(item: AdminStudio) {
  if (typeof window === 'undefined') return { official: '', app: '', edit: '' };
  const { hostname, origin } = window.location;
  const subdomain = usesSubdomainRouting(hostname);
  const root = subdomain ? `https://${item.slug}.${PRODUCTION_DOMAIN}` : origin;
  const official = subdomain ? root : `${root}/c/${item.slug}`;
  const rootDomain = subdomain ? `https://${PRODUCTION_DOMAIN}` : origin;
  const app = item.app_short_code
    ? `${rootDomain}/a/${item.app_short_code}`
    : `${rootDomain}/api/professional/login?slug=${item.slug}&token=${item.edit_token}`;
  const edit = item.app_short_code ? `${root}/e/${item.app_short_code}` : `${official}?edit=${item.edit_token}`;
  return { official, app, edit };
}

function statusBadge(item: AdminStudio): { text: string; className: string } {
  if (item.disabled) return { text: 'Desativada', className: 'bg-slate-700 text-slate-300' };
  if (item.plan_status === 'preview') {
    return isPreviewExpired(item)
      ? { text: 'Prévia vencida', className: 'bg-slate-700 text-slate-300' }
      : { text: 'Prévia', className: 'bg-sky-500/15 text-sky-300' };
  }
  if (item.manual_plan) return { text: 'Liberada à mão', className: 'bg-amber-500/15 text-amber-300' };
  if (isTrial(item)) {
    const days = trialDaysLeft(item.paid_until);
    return { text: `Teste: ${trialDaysLeftLabel(days)}`, className: days > 0 ? 'bg-violet-500/15 text-violet-300' : 'bg-slate-700 text-slate-300' };
  }
  if (isAccessLapsed(item)) return { text: 'Fora do ar', className: 'bg-red-500/15 text-red-300' };
  return { text: STATUS_LABEL[item.plan_status], className: 'bg-emerald-500/15 text-emerald-300' };
}

export default function AdminCatalogosPage() {
  const [studios, setStudios] = useState<AdminStudio[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<ListFilter>('pagantes');
  const [query, setQuery] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  // "+1 mês/+1 ano/+1 mês Pro" pedem confirmação (2026-12-30): dois cliques
  // sem querer ativaram testadoras como pagantes.
  const [confirmActivate, setConfirmActivate] = useState<{ id: string; plan: CaktoProductKey } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const fetchStudios = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/admin/catalogs-list', { credentials: 'same-origin' });
      const result = await res.json();
      if (result.success) setStudios(result.catalogs as AdminStudio[]);
      else showToast('❌ Erro ao buscar estúdios.');
    } catch {
      showToast('❌ Erro ao buscar estúdios.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchStudios();
  }, []);

  const patch = async (item: AdminStudio, updates: Partial<Pick<AdminStudio, 'disabled' | 'manual_plan' | 'manual_pro'>>, okMsg: string) => {
    setBusyId(item.id);
    try {
      const res = await fetch('/api/admin/catalog-actions', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item.id, ...updates }),
      });
      const result = await res.json();
      if (!result.success) throw new Error(result.message);
      setStudios((list) => list.map((s) => (s.id === item.id ? { ...s, ...updates } : s)));
      showToast(okMsg);
    } catch (err) {
      showToast(`❌ ${err instanceof Error ? err.message : 'Erro ao salvar.'}`);
    } finally {
      setBusyId(null);
    }
  };

  const activateCakto = async (item: AdminStudio, plan: 'mensal' | 'anual' | 'pro_mensal') => {
    setBusyId(item.id);
    try {
      const res = await fetch('/api/admin/cakto', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item.id, plan }),
      });
      const result = await res.json();
      if (!result.success) throw new Error(result.message);
      showToast(
        plan === 'pro_mensal'
          ? `✅ Pro ativado até ${formatDate(result.proUntil)}`
          : `✅ ${plan === 'anual' ? 'Anual' : 'Mensal'} ativado até ${formatDate(result.paidUntil)}`
      );
      await fetchStudios();
    } catch (err) {
      showToast(`❌ ${err instanceof Error ? err.message : 'Erro ao ativar.'}`);
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (item: AdminStudio) => {
    setBusyId(item.id);
    try {
      const res = await fetch('/api/admin/catalog-actions', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item.id }),
      });
      const result = await res.json();
      if (!result.success) throw new Error(result.message);
      setStudios((list) => list.filter((s) => s.id !== item.id));
      showToast('🗑️ Estúdio excluído.');
    } catch (err) {
      showToast(`❌ ${err instanceof Error ? err.message : 'Erro ao excluir.'}`);
    } finally {
      setBusyId(null);
      setConfirmDeleteId(null);
    }
  };

  const counts = useMemo(
    () => ({
      pagantes: studios.filter((s) => (s.plan_status !== 'preview' && !isTrial(s)) || s.manual_plan).length,
      testes: studios.filter(isTrial).length,
      vencidos: studios.filter(isLapsedPayer).length,
      previas: studios.filter((s) => s.plan_status === 'preview' && !s.manual_plan).length,
      todos: studios.length,
    }),
    [studios]
  );

  const visible = studios.filter((s) => {
    const isPreview = s.plan_status === 'preview' && !s.manual_plan;
    if (filter === 'pagantes' && (isPreview || isTrial(s))) return false;
    if (filter === 'testes' && !isTrial(s)) return false;
    if (filter === 'previas' && !isPreview) return false;
    if (filter === 'vencidos' && !isLapsedPayer(s)) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return [s.owner_name, s.studio_name, s.slug, s.billing_email, s.whatsapp].some((v) => (v || '').toLowerCase().includes(q));
  });

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 px-4 py-8">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between gap-3 mb-6">
          <Link href="/admin" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white">
            <ArrowLeft className="w-4 h-4" /> Admin
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/admin/cakto"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold text-slate-300 hover:text-white"
            >
              <Webhook className="w-4 h-4" /> Cakto
            </Link>
            <button
              type="button"
              onClick={fetchStudios}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold text-slate-300 hover:text-white"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} /> Atualizar
            </button>
          </div>
        </div>

        <h1 className="font-serif text-2xl font-bold mb-4">Estúdios</h1>

        <div className="flex flex-wrap gap-2 mb-3">
          {(['pagantes', 'testes', 'vencidos', 'previas', 'todos'] as ListFilter[]).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold border ${
                filter === f ? 'bg-rose-500 border-rose-500 text-white' : 'bg-slate-900 border-slate-800 text-slate-400'
              }`}
            >
              {FILTER_LABEL[f]} ({counts[f]})
            </button>
          ))}
        </div>

        <label className="flex items-center gap-2 px-3 py-2.5 mb-5 rounded-xl bg-slate-900 border border-slate-800">
          <Search className="w-4 h-4 text-slate-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por nome, slug, e-mail ou WhatsApp"
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-slate-600"
          />
        </label>

        {isLoading && studios.length === 0 ? (
          <p className="text-sm text-slate-500">Carregando…</p>
        ) : visible.length === 0 ? (
          <p className="text-sm text-slate-500">Nenhum estúdio aqui.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {visible.map((item) => {
              const badge = statusBadge(item);
              const links = buildLinks(item);
              const busy = busyId === item.id;
              const whatsapp = normalizeWhatsappBR(item.whatsapp);
              return (
                <li key={item.id} className="rounded-2xl bg-slate-900 border border-slate-800 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-bold text-[15px] truncate">{item.owner_name}</p>
                      <p className="text-xs text-slate-500 truncate">
                        {item.slug} · criado em {formatDate(item.created_at)}
                        {item.billing_email ? ` · ${item.billing_email}` : ''}
                      </p>
                    </div>
                    <div className="shrink-0 flex gap-1.5">
                      {hasProAccess(item) && (
                        <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-fuchsia-500/15 text-fuchsia-300">Pro</span>
                      )}
                      <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${badge.className}`}>{badge.text}</span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-400 mt-2">
                    {item.plan_status === 'preview'
                      ? `Prévia até ${formatDate(item.preview_expires_at)}`
                      : isTrial(item)
                        ? `Teste grátis até ${formatDate(item.paid_until)}`
                        : `${item.cakto_plan === 'anual' ? 'Anual' : item.cakto_plan === 'mensal' ? 'Mensal' : 'Sem plano'} · pago até ${formatDate(item.paid_until)}`}
                    {hasPaidAccess(item) && item.agenda_paused ? ' · agenda pausada' : ''}
                  </p>

                  <div className="flex flex-wrap gap-2 mt-3">
                    <a href={links.official} target="_blank" rel="noopener noreferrer" className="admin-chip">
                      <ExternalLink className="w-3.5 h-3.5" /> Catálogo
                    </a>
                    <a href={links.app} target="_blank" rel="noopener noreferrer" className="admin-chip" title="Abre o app logado como ela, para suporte">
                      <Smartphone className="w-3.5 h-3.5" /> Entrar no app
                    </a>
                    <a href={links.edit} target="_blank" rel="noopener noreferrer" className="admin-chip">
                      <Pencil className="w-3.5 h-3.5" /> Editar
                    </a>
                    {/* Teste grátis (2026-12-30): abre a página com as mensagens
                     *  prontas (acesso / já mexeu / follow-up) e o celular do teste. */}
                    {isTrial(item) && hasPaidAccess(item) ? (
                      <Link href={`/admin/entregar/${encodeURIComponent(item.slug)}`} className="admin-chip">
                        <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                      </Link>
                    ) : (
                      whatsapp && (
                        <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer" className="admin-chip">
                          <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                        </a>
                      )
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setOpenId(openId === item.id ? null : item.id)}
                    aria-expanded={openId === item.id}
                    className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-slate-400 hover:text-white"
                  >
                    Detalhe <ChevronDown className={`w-3.5 h-3.5 transition-transform ${openId === item.id ? 'rotate-180' : ''}`} />
                  </button>
                  {openId === item.id && (
                    <dl className="mt-2 grid grid-cols-[auto,1fr] gap-x-4 gap-y-1 text-xs" data-admin-detail>
                      <dt className="text-slate-500">Estúdio</dt>
                      <dd className="text-slate-300">{item.studio_name || '-'}</dd>
                      <dt className="text-slate-500">WhatsApp</dt>
                      <dd className="text-slate-300">{item.whatsapp || '-'}</dd>
                      <dt className="text-slate-500">E-mail da compra</dt>
                      <dd className="text-slate-300 break-all">{item.billing_email || '-'}</dd>
                      <dt className="text-slate-500">Login criado</dt>
                      <dd className="text-slate-300 break-all">{item.account_email || 'ainda não'}</dd>
                      <dt className="text-slate-500">Plano</dt>
                      <dd className="text-slate-300">
                        {item.cakto_plan === 'anual' ? 'Anual (Pix)' : item.cakto_plan === 'mensal' ? 'Mensal' : '-'} · {STATUS_LABEL[item.plan_status]}
                      </dd>
                      <dt className="text-slate-500">Pago até</dt>
                      <dd className="text-slate-300">{formatDate(item.paid_until)}</dd>
                      <dt className="text-slate-500">Pro</dt>
                      <dd className="text-slate-300">
                        {item.manual_pro ? 'Liberado à mão' : item.pro_until ? `até ${formatDate(item.pro_until)}` : 'não'}
                      </dd>
                      <dt className="text-slate-500">Origem</dt>
                      <dd className="text-slate-300">{SOURCE_LABEL[item.acquisition_source || ''] || item.acquisition_source || '-'}</dd>
                      <dt className="text-slate-500">Pagamentos</dt>
                      <dd>
                        <Link href={`/admin/cakto?slug=${encodeURIComponent(item.slug)}`} className="text-rose-300 font-bold hover:text-rose-200">
                          Ver avisos da Cakto deste estúdio
                        </Link>
                      </dd>
                    </dl>
                  )}

                  <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-slate-800">
                    {confirmActivate?.id === item.id ? (
                      <span className="w-full flex flex-wrap items-center gap-2 text-xs">
                        <span className="text-amber-200 font-bold">
                          {confirmActivate.plan === 'pro_mensal'
                            ? `Dar +1 mês de Pro para ${item.studio_name || item.slug}?`
                            : `Ativar o ${confirmActivate.plan === 'anual' ? 'Anual' : 'Mensal'} para ${item.studio_name || item.slug} até ${formatDate(
                                computePaidUntil(confirmActivate.plan, item.paid_until)
                              )}?`}
                          {isTrial(item) && ' Ela está no teste grátis: vira pagante.'}
                        </span>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            const plan = confirmActivate.plan;
                            setConfirmActivate(null);
                            activateCakto(item, plan);
                          }}
                          className="admin-chip !border-amber-400/50 !text-amber-200"
                        >
                          Sim, ativar
                        </button>
                        <button type="button" onClick={() => setConfirmActivate(null)} className="admin-chip">
                          Cancelar
                        </button>
                      </span>
                    ) : (
                      <>
                        <button type="button" disabled={busy} onClick={() => setConfirmActivate({ id: item.id, plan: 'mensal' })} className="admin-chip">
                          + 1 mês
                        </button>
                        <button type="button" disabled={busy} onClick={() => setConfirmActivate({ id: item.id, plan: 'anual' })} className="admin-chip">
                          + 1 ano
                        </button>
                        <button type="button" disabled={busy} onClick={() => setConfirmActivate({ id: item.id, plan: 'pro_mensal' })} className="admin-chip">
                          + 1 mês Pro
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        patch(item, { manual_plan: !item.manual_plan }, item.manual_plan ? 'Liberação manual removida.' : 'Liberado à mão.')
                      }
                      className="admin-chip"
                    >
                      {item.manual_plan ? 'Tirar liberação manual' : 'Liberar à mão'}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => patch(item, { manual_pro: !item.manual_pro }, item.manual_pro ? 'Pro à mão removido.' : 'Pro liberado à mão.')}
                      className="admin-chip"
                    >
                      {item.manual_pro ? 'Tirar Pro à mão' : 'Pro à mão'}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => patch(item, { disabled: !item.disabled }, item.disabled ? 'Estúdio reativado.' : 'Estúdio desativado.')}
                      className="admin-chip"
                    >
                      {item.disabled ? 'Reativar' : 'Desativar'}
                    </button>
                    {confirmDeleteId === item.id ? (
                      <span className="inline-flex items-center gap-2 text-xs">
                        <span className="text-red-300 font-bold">Apagar tudo dela?</span>
                        <button type="button" disabled={busy} onClick={() => remove(item)} className="admin-chip !border-red-500/40 !text-red-300">
                          Sim, excluir
                        </button>
                        <button type="button" onClick={() => setConfirmDeleteId(null)} className="admin-chip">
                          Cancelar
                        </button>
                      </span>
                    ) : (
                      <button type="button" disabled={busy} onClick={() => setConfirmDeleteId(item.id)} className="admin-chip !text-red-300">
                        <Trash2 className="w-3.5 h-3.5" /> Excluir
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-sm shadow-xl">
          {toast}
        </div>
      )}

      <style>{`
        .admin-chip {
          display: inline-flex; align-items: center; gap: 6px;
          padding: 6px 10px; border-radius: 10px;
          background: rgb(15 23 42); border: 1px solid rgb(30 41 59);
          font-size: 12px; font-weight: 700; color: rgb(203 213 225);
        }
        .admin-chip:hover { color: white; }
        .admin-chip:disabled { opacity: .5; }
      `}</style>
    </main>
  );
}
