import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { checkRateLimit } from '@/lib/rate-limit';
import { cleanPreviewEdit } from '@/lib/preview-edit';
import { getOwnPreview } from '@/lib/preview-owner';
import { isValidServiceId } from '@/lib/studio-service';

function fail(status: number, message: string) {
  return NextResponse.json({ success: false, message }, { status });
}

const SAVE_ERROR = 'Não conseguimos salvar agora. Tente de novo em instantes.';

/** POST /api/preview/service — edita UM serviço da prévia grátis (2026-12-22).
 *
 *  Só quem criou a prévia (cookie) e só enquanto ela está no ar. Não cria nem
 *  apaga serviço, não recebe foto, WhatsApp ou outro dado do estúdio. O que
 *  ela muda aqui continua depois do pagamento: a compra ativa este mesmo
 *  estúdio. */
export async function POST(request: Request) {
  const own = await getOwnPreview();
  if (!own) return fail(403, 'Sua prévia expirou. Crie de novo para continuar editando.');

  if (!(await checkRateLimit(`preview-edit:${own.id}`, 60, 10 * 60))) {
    return fail(429, 'Muitas mudanças seguidas. Espere um minutinho e tente de novo.');
  }

  const parsed = cleanPreviewEdit(await request.json().catch(() => null));
  if (!parsed.ok) return fail(400, parsed.message);
  const { id, variations, ...fields } = parsed.edit;
  if (!isValidServiceId(id)) return fail(404, 'Serviço não encontrado.');

  const { data: services, error: listError } = await supabaseAdmin
    .from('services')
    .select('id, active')
    .eq('studio_id', own.id);
  if (listError) {
    console.error('[Preview Service] Erro ao listar:', listError);
    return fail(500, SAVE_ERROR);
  }
  if (!services?.some((s) => s.id === id)) return fail(404, 'Serviço não encontrado.');
  if (!fields.active && !services.some((s) => s.id !== id && s.active)) {
    return fail(400, 'Deixe pelo menos um serviço aparecendo no catálogo.');
  }

  const { error } = await supabaseAdmin.from('services').update(fields).eq('id', id).eq('studio_id', own.id);
  if (error) {
    console.error('[Preview Service] Erro ao salvar serviço:', error);
    return fail(500, SAVE_ERROR);
  }

  // Só opções que já são deste serviço (o filtro ignora qualquer outro id).
  for (const v of variations) {
    if (!isValidServiceId(v.id)) continue;
    const { error: varError } = await supabaseAdmin
      .from('service_variations')
      .update({ price: v.price, duration_minutes: v.duration_minutes })
      .eq('id', v.id)
      .eq('service_id', id);
    if (varError) {
      console.error('[Preview Service] Erro ao salvar opção:', varError);
      return fail(500, SAVE_ERROR);
    }
  }

  return NextResponse.json({ success: true, service: parsed.edit });
}
