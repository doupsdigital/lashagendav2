import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { isProfessionalRequestAuthorized, PROFESSIONAL_SESSION_COOKIE } from '@/lib/professional-session';

/** PUT /api/professional/app-theme
 *  Body: { slug?, theme: 'rose' | 'luxury' }
 *  Troca `studios.app_theme` — a aparência do app da profissional
 *  (Configurações → "Aparência do app"). Separado do tema do catálogo.
 *  Só aparência: vale também com o acesso vencido. */
export async function PUT(request: Request) {
  try {
    const ip = getClientIp(request);
    const allowed = await checkRateLimit(`professional-app-theme:${ip}`, 20, 5 * 60);
    if (!allowed) {
      return NextResponse.json({ success: false, message: 'Muitas tentativas. Aguarde alguns minutos.' }, { status: 429 });
    }

    const body = await request.json();
    let { slug } = body as { slug?: string };
    const { theme } = body as { theme?: string };

    if (!slug) {
      const cookieStore = await cookies();
      const cookieVal = cookieStore.get(PROFESSIONAL_SESSION_COOKIE)?.value;
      if (cookieVal) slug = cookieVal.split('.')[0];
    }

    if (!slug || (theme !== 'rose' && theme !== 'luxury')) {
      return NextResponse.json({ success: false, message: 'Dados inválidos.' }, { status: 400 });
    }

    const normalizedSlug = slug.toLowerCase().trim();
    if (!(await isProfessionalRequestAuthorized(normalizedSlug))) {
      return NextResponse.json({ success: false, message: 'Sessão inválida ou expirada.' }, { status: 401 });
    }

    const { data: studio, error: findErr } = await supabaseAdmin
      .from('studios')
      .select('id')
      .eq('slug', normalizedSlug)
      .maybeSingle();
    if (findErr || !studio) {
      return NextResponse.json({ success: false, message: 'Catálogo não encontrado.' }, { status: 404 });
    }

    const { error: updateErr } = await supabaseAdmin.from('studios').update({ app_theme: theme }).eq('id', studio.id);
    if (updateErr) {
      console.error('[API App Theme] Erro ao atualizar:', updateErr);
      return NextResponse.json({ success: false, message: 'Erro ao salvar.' }, { status: 500 });
    }

    return NextResponse.json({ success: true, app_theme: theme });
  } catch (error) {
    console.error('[API App Theme Exception]:', error);
    return NextResponse.json({ success: false, message: 'Erro interno.' }, { status: 500 });
  }
}
