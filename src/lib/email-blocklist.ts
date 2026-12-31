import 'server-only';
import { supabaseAdmin } from '@/lib/supabase-admin';

/** E-mails bloqueados (2026-12-31, `docs/migrations/20261231_email_bloqueado.sql`).
 *  Endereço que o Resend recusou uma vez não recebe mais nada: tentar de novo
 *  só gera outra recusa e outro aviso no Telegram. */

/** Já está bloqueado? Erro no banco não bloqueia: na dúvida, tenta mandar. */
export async function isEmailBlocked(email: string): Promise<boolean> {
  const address = email.trim().toLowerCase();
  if (!address) return false;
  try {
    const { data, error } = await supabaseAdmin.from('email_blocklist').select('email').eq('email', address).maybeSingle();
    if (error) {
      console.error('[email-blocklist] Erro ao conferir:', error.message);
      return false;
    }
    return !!data;
  } catch (error) {
    console.error('[email-blocklist] Exceção ao conferir:', error);
    return false;
  }
}

/** Bloqueia o endereço. `true` só na primeira vez (para avisar uma vez só). */
export async function blockEmail(email: string, problem: string, reason: string | null): Promise<boolean> {
  const address = email.trim().toLowerCase();
  if (!address) return false;
  try {
    const { data, error } = await supabaseAdmin
      .from('email_blocklist')
      .upsert({ email: address, problem, reason }, { onConflict: 'email', ignoreDuplicates: true })
      .select('email');
    if (error) {
      console.error('[email-blocklist] Erro ao bloquear:', error.message);
      return true; // sem saber, avisa
    }
    return (data?.length ?? 0) > 0;
  } catch (error) {
    console.error('[email-blocklist] Exceção ao bloquear:', error);
    return true;
  }
}
