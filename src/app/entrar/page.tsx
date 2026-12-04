import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getProfessionalSessionSlug } from '@/lib/professional-session';
import { ProfessionalLoginForm } from '@/components/auth/ProfessionalLoginForm';

export const metadata: Metadata = {
  title: 'Entrar — LashAgenda',
};

/** Já com login neste aparelho, vai direto para o app — inclusive quando o
 *  app instalado abre pela raiz (ver `InstalledHomeRedirect`). */
export default async function EntrarPage() {
  const slug = await getProfessionalSessionSlug();
  if (slug) redirect(`/app/${slug}/inicio`);
  return <ProfessionalLoginForm />;
}
