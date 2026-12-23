import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { utmOnly, type AdOrigin } from './ad-origin';

/** Registro da prévia para os números do admin, com o anúncio de onde veio.
 *  O estúdio guarda a origem completa (vai no link do checkout) e o número do
 *  registro; o registro não aponta para o estúdio nem tem dado da lead, e fica
 *  quando a prévia ou o teste é apagado. Nunca lança: medir não pode
 *  atrapalhar a prévia. */
export async function logPreviewCreated(studioId: string, origin: AdOrigin): Promise<void> {
  try {
    const { data, error } = await supabaseAdmin.from('preview_log').insert({ origin: utmOnly(origin) }).select('id').single();
    if (error) {
      // Coluna ainda não criada: pelo menos conta a prévia.
      console.warn('[Preview Origin] registro sem origem:', error.message);
      const { error: plainError } = await supabaseAdmin.from('preview_log').insert({});
      if (plainError) console.warn('[Preview Origin] preview_log:', plainError.message);
      return;
    }
    const { error: linkError } = await supabaseAdmin.from('studios').update({ ad_origin: origin, preview_log_id: data.id }).eq('id', studioId);
    if (linkError) console.warn('[Preview Origin] estúdio sem origem:', linkError.message);
  } catch (error) {
    console.warn('[Preview Origin] exceção:', error);
  }
}

/** Marca no registro que a prévia virou teste ou primeira assinatura (só a
 *  primeira vez). Nunca lança: a venda e o teste não dependem disto. */
export async function markPreviewStep(studioId: string, step: 'trial_at' | 'paid_at'): Promise<void> {
  try {
    const { data, error } = await supabaseAdmin.from('studios').select('preview_log_id').eq('id', studioId).maybeSingle();
    if (error) throw new Error(error.message);
    if (!data?.preview_log_id) return;
    const { error: markError } = await supabaseAdmin
      .from('preview_log')
      .update({ [step]: new Date().toISOString() })
      .eq('id', data.preview_log_id)
      .is(step, null);
    if (markError) throw new Error(markError.message);
  } catch (error) {
    console.warn('[Preview Origin] passo não marcado:', step, error);
  }
}
