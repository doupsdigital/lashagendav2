import { NextResponse } from 'next/server';
import { lapsedResponse, proRequiredResponse } from '@/lib/access-guard';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { isProfessionalRequestAuthorized } from '@/lib/professional-session';
import { getStudioBySlug, normalizeSlug } from '@/lib/studio-service';
import { loyaltyActive, loyaltySettingsFromRow } from '@/lib/clients/loyalty';
import { redeemLoyalty } from '@/lib/clients/loyalty-service';

/** POST /api/professional/loyalty/redeem — "Prêmio usado" (Pro, parte 2 H).
 *  Corpo: { slug, clientId }. */
export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    if (!(await checkRateLimit(`professional-loyalty-redeem:${ip}`, 30, 5 * 60))) {
      return NextResponse.json({ success: false, message: 'Muitas tentativas. Aguarde alguns minutos.' }, { status: 429 });
    }
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const slug = normalizeSlug(typeof body.slug === 'string' ? body.slug : '');
    const clientId = typeof body.clientId === 'string' ? body.clientId : '';
    if (!slug || !clientId) return NextResponse.json({ success: false, message: 'Dados incompletos.' }, { status: 400 });
    if (!(await isProfessionalRequestAuthorized(slug))) {
      return NextResponse.json({ success: false, message: 'Sessão inválida ou expirada.' }, { status: 401 });
    }
    const studio = await getStudioBySlug(slug);
    if (!studio) return NextResponse.json({ success: false, message: 'Catálogo não encontrado.' }, { status: 404 });
    const blocked = lapsedResponse(studio) || proRequiredResponse(studio, 'loyalty');
    if (blocked) return blocked;

    const settings = loyaltySettingsFromRow(studio);
    if (!loyaltyActive(settings, true)) {
      return NextResponse.json({ success: false, message: 'O cartão fidelidade está desligado.' }, { status: 400 });
    }
    const result = await redeemLoyalty(studio.id, clientId, settings);
    if (!result.ok) {
      const map = {
        not_found: [404, 'Cliente não encontrada.'],
        not_ready: [409, 'O cartão desta cliente ainda não está completo.'],
        error: [500, 'Não foi possível salvar. Tente de novo.'],
      } as const;
      const [status, message] = map[result.reason];
      return NextResponse.json({ success: false, message }, { status });
    }
    return NextResponse.json({ success: true, card: result.card });
  } catch (error) {
    console.error('[API Loyalty redeem]:', error instanceof Error ? error.message : 'erro');
    return NextResponse.json({ success: false, message: 'Erro interno.' }, { status: 500 });
  }
}
