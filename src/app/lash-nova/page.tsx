import { redirect } from 'next/navigation';

/** A página de teste das animações (2026-12-15) virou a landing oficial
 *  (`/lash`); o endereço antigo só leva para lá. */
export default function LashNovaPage() {
  redirect('/lash');
}
