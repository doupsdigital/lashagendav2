import { NextResponse } from 'next/server';
import { lapsedResponse, proRequiredResponse } from '@/lib/access-guard';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { isProfessionalRequestAuthorized } from '@/lib/professional-session';
import { getStudioBySlug, normalizeSlug } from '@/lib/studio-service';
import { getManualBookingServices } from '@/lib/scheduling/agenda-service';
import { cleanLoyaltySettings, loyaltySettingsFromRow } from '@/lib/clients/loyalty';
import { saveLoyaltySettings } from '@/lib/clients/loyalty-service';

/** PUT /api/professional/loyalty — cartão fidelidade (Pro, parte 2 H).
 *  Corpo: { slug, enabled, goal, reward, serviceIds }. */
export async function PUT(request: Request) {
  try {
    const ip = getClientIp(request);
    if (!(await checkRateLimit(`professional-loyalty:${ip}`, 30, 5 * 60))) {
      return NextResponse.json({ success: false, message: 'Muitas tentativas. Aguarde alguns minutos.' }, { status: 429 });
    }
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const slug = normalizeSlug(typeof body.slug === 'string' ? body.slug : '');
    if (!slug) return NextResponse.json({ success: false, message: 'Catálogo não informado.' }, { status: 400 });
    if (!(await isProfessionalRequestAuthorized(slug))) {
      return NextResponse.json({ success: false, message: 'Sessão inválida ou expirada.' }, { status: 401 });
    }
    const studio = await getStudioBySlug(slug);
    if (!studio) return NextResponse.json({ success: false, message: 'Catálogo não encontrado.' }, { status: 404 });
    const blocked = lapsedResponse(studio) || proRequiredResponse(studio, 'loyalty');
    if (blocked) return blocked;

    const services = await getManualBookingServices(studio.id);
    const clean = cleanLoyaltySettings(body, services.map((s) => s.id));
    if (!clean.ok) return NextResponse.json({ success: false, field: clean.field, message: clean.message }, { status: 400 });
    const settings = await saveLoyaltySettings(studio.id, clean.data, loyaltySettingsFromRow(studio).startedAt);
    if (!settings) return NextResponse.json({ success: false, message: 'Não foi possível salvar. Tente de novo.' }, { status: 500 });
    return NextResponse.json({ success: true, settings });
  } catch (error) {
    console.error('[API Loyalty]:', error instanceof Error ? error.message : 'erro');
    return NextResponse.json({ success: false, message: 'Erro interno.' }, { status: 500 });
  }
}
