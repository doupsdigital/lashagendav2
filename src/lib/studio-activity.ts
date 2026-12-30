import { supabaseAdmin } from '@/lib/supabase-admin';

/** Registro do que a profissional fez no app (2026-12-29), para o termômetro
 *  do teste grátis (`trial-thermometer.ts`). Uma linha por tipo e dia
 *  (`docs/migrations/20261229_termometro.sql`). Nunca lança: é medição, não
 *  pode quebrar a tela nem o salvamento. */
/** `services` = adicionou ou mudou serviço (só apagar não conta). */
export type StudioActivityKind = 'visit' | 'cover' | 'photo' | 'catalog' | 'services';

/** Dia de hoje em São Paulo (AAAA-MM-DD). */
export function spDay(at: Date = new Date()): string {
  return at.toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
}

export async function recordStudioActivity(studioId: string, kinds: StudioActivityKind[]): Promise<void> {
  if (!studioId || kinds.length === 0) return;
  const day = spDay();
  try {
    const { error } = await supabaseAdmin
      .from('studio_activity')
      .upsert(
        kinds.map((kind) => ({ studio_id: studioId, kind, day })),
        { onConflict: 'studio_id,kind,day', ignoreDuplicates: true }
      );
    if (error) console.error('[studio-activity] Erro ao registrar:', error.message);
  } catch (error) {
    console.error('[studio-activity] Exceção:', error);
  }
}
