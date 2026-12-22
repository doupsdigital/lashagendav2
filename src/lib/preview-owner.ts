import 'server-only';
import { cookies } from 'next/headers';
import { supabaseAdmin } from './supabase-admin';
import { PREVIEW_SESSION_COOKIE, readPreviewSession } from './preview-session';
import { isPreviewExpired, isPreviewStudio } from './studio-access';

/** Prévia no ar criada por ESTE navegador (cookie `sm_preview` amarrado ao
 *  `preview_code`), ou `null`. Quem só recebeu o link não tem o cookie; no
 *  subdomínio dela o cookie também não chega (é do endereço principal), então
 *  lá a página é sempre só para ver. */
export async function getOwnPreview(): Promise<{ id: string; slug: string } | null> {
  const session = readPreviewSession((await cookies()).get(PREVIEW_SESSION_COOKIE)?.value);
  if (!session) return null;
  const { data } = await supabaseAdmin
    .from('studios')
    .select('id, slug, plan_status, preview_code, preview_expires_at')
    .eq('slug', session.slug)
    .maybeSingle();
  if (!data || data.preview_code !== session.previewCode || !isPreviewStudio(data) || isPreviewExpired(data)) return null;
  return { id: data.id as string, slug: data.slug as string };
}
