import 'server-only';
import { supabaseAdmin } from '../supabase-admin';
import type { DepositSettings } from './deposit';

/** Grava a configuração do sinal (já conferida por `cleanDepositSettings`). */
export async function saveDepositSettings(studioId: string, data: DepositSettings): Promise<boolean> {
  const { error } = await supabaseAdmin
    .from('studios')
    .update({
      deposit_enabled: data.enabled,
      deposit_amount: data.amount,
      deposit_pix_key: data.pixKey || null,
      deposit_deadline_hours: data.deadlineHours,
    })
    .eq('id', studioId);
  if (error) console.error('[deposit-service] gravação:', error.message);
  return !error;
}
