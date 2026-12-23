import 'server-only';
import { NextResponse } from 'next/server';
import { supabaseAdmin } from './supabase-admin';
import { isAccessLapsed, isTrialStudio, studioHasFeature, type StudioAccessFields, type StudioFeature } from './studio-access';

/** Acesso vencido = app só leitura (F11.7, decisão da dona em 2026-11-27).
 *  Ela continua vendo agenda, clientes e fichas (os dados são dela), mas
 *  nenhuma rota que cria ou altera algo aceita. Ficam liberados: entrar/sair,
 *  criar acesso, notificações e o que a LGPD pede que ela sempre consiga
 *  atender — apagar uma cliente e retirar a autorização da ficha de saúde. */
export const ACCESS_LAPSED_MESSAGE = 'Seu acesso venceu. Renove no Início para voltar a editar. Nada foi apagado.';

export const TRIAL_ENDED_MESSAGE = 'Seu teste acabou. Assine no Início para voltar a editar. Nada foi apagado.';

type AccessFields = Pick<StudioAccessFields, 'plan_status' | 'paid_until' | 'manual_plan'>;

export function lapsedResponse(studio: AccessFields | null | undefined): NextResponse | null {
  if (!studio || !isAccessLapsed(studio)) return null;
  return NextResponse.json({ success: false, code: 'access_lapsed', message: isTrialStudio(studio) ? TRIAL_ENDED_MESSAGE : ACCESS_LAPSED_MESSAGE }, { status: 403 });
}

/** Recurso do plano Pro (parte 2): sem Pro, a rota recusa com `pro_required`.
 *  Bloqueio de verdade no servidor — a tela só esconde. */
export const PRO_REQUIRED_MESSAGE = 'Este recurso é do LashAgenda Pro.';

export function proRequiredResponse(
  studio: Pick<StudioAccessFields, 'pro_until' | 'manual_pro'> | null | undefined,
  feature: StudioFeature
): NextResponse | null {
  if (studioHasFeature(studio, feature)) return null;
  return NextResponse.json({ success: false, code: 'pro_required', message: PRO_REQUIRED_MESSAGE }, { status: 403 });
}

export async function lapsedResponseForSlug(slug: string): Promise<NextResponse | null> {
  const { data } = await supabaseAdmin
    .from('studios')
    .select('plan_status, paid_until, manual_plan')
    .eq('slug', slug)
    .maybeSingle();
  return lapsedResponse(data as AccessFields | null);
}
