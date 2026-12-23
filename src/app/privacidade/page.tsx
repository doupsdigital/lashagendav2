import type { Metadata } from 'next';
import Link from 'next/link';
import { supportWhatsappUrl } from '@/lib/support';

/** Política de privacidade (F14). Exigida pelo Google para publicar o login
 *  com Google; o endereço `www.lashagenda.com/privacidade` está no Branding
 *  do Google Cloud. Página pública e sem pixel (a seção 5 e a 6 avisam do
 *  pixel da Meta nas páginas de venda — F15.2, 2026-12-20). Regra de saúde
 *  (DECISOES_DE_PRODUTO, seção 5): a ficha é citada só como "fichas de
 *  atendimento" e "informações sensíveis", sem os termos proibidos. */
export const metadata: Metadata = {
  title: 'Política de Privacidade — LashAgenda',
  description: 'Como o LashAgenda cuida dos dados das profissionais e das clientes delas.',
};

const UPDATED_AT = '23 de dezembro de 2026';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="font-serif-pro font-bold text-xl text-ink">{title}</h2>
      <div className="space-y-2 text-[15px] text-ink-soft leading-relaxed">{children}</div>
    </section>
  );
}

export default function PrivacidadePage() {
  const supportUrl = supportWhatsappUrl('Olá! Tenho uma dúvida sobre os meus dados no LashAgenda.');

  return (
    <main className="min-h-screen bg-cream text-ink px-5 py-10">
      <article className="max-w-2xl mx-auto space-y-8">
        <header className="space-y-2">
          <Link href="/" className="text-[13px] font-bold text-rose-600">
            LashAgenda
          </Link>
          <h1 className="font-serif-pro font-bold text-3xl text-ink">Política de Privacidade</h1>
          <p className="text-[13px] text-ink-faint">Última atualização: {UPDATED_AT}</p>
          <p className="text-[15px] text-ink-soft leading-relaxed">
            O LashAgenda é um aplicativo para lash designers: catálogo de serviços, agendamento online,
            agenda e cadastro de clientes. Aqui explicamos, em linguagem simples, quais dados guardamos,
            para que usamos e como você pode pedir para ver, corrigir ou apagar os seus dados, conforme a
            Lei Geral de Proteção de Dados (LGPD, Lei 13.709/2018).
          </p>
        </header>

        <Section title="1. De quem são os dados">
          <p>Existem dois grupos de pessoas no LashAgenda:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>A profissional</strong>, que assina o LashAgenda. Para os dados dela, o LashAgenda é
              quem decide como eles são usados.
            </li>
            <li>
              <strong>As clientes da profissional</strong>, que agendam pelo link dela ou são cadastradas
              por ela. Quem decide sobre esses dados é a profissional; o LashAgenda guarda e organiza esses
              dados em nome dela, só para que o app funcione.
            </li>
          </ul>
        </Section>

        <Section title="2. Dados da profissional">
          <ul className="list-disc pl-5 space-y-1">
            <li>Nome, nome do estúdio, e-mail, WhatsApp, Instagram e endereço que ela informar.</li>
            <li>Fotos, serviços, preços e horários de atendimento que ela colocar no catálogo.</li>
            <li>
              Teste grátis: o e-mail e o WhatsApp informados para começar, usados para mandar o acesso, falar
              sobre o teste e evitar testes repetidos.
            </li>
            <li>
              Login: e-mail e senha (a senha fica guardada de forma protegida, nunca em texto aberto), ou a
              conta Google. Com o Google, recebemos apenas o nome, o e-mail e a foto do perfil; nunca a
              senha do Google.
            </li>
            <li>
              Pagamento: a assinatura é paga pela Cakto. Não recebemos os dados do cartão; recebemos da
              Cakto o e-mail da compra, o plano e a situação do pagamento.
            </li>
          </ul>
        </Section>

        <Section title="3. Dados das clientes da profissional">
          <ul className="list-disc pl-5 space-y-1">
            <li>Ao agendar pelo link: nome, WhatsApp, serviço escolhido, data e horário.</li>
            <li>
              O que a profissional registrar no app: histórico de atendimentos, valores, anotações e fichas
              de atendimento.
            </li>
          </ul>
          <p>
            As fichas de atendimento podem conter informações sensíveis. Elas só são preenchidas com a
            autorização da cliente, registrada no app pela profissional, e só a profissional vê essas
            informações, dentro do app. A cliente pode retirar a autorização a qualquer momento, pedindo à
            profissional; ao retirar, as informações sensíveis são apagadas.
          </p>
          <p>
            Nada das fichas aparece no catálogo público nem no link de agendamento da cliente.
          </p>
        </Section>

        <Section title="4. Para que usamos os dados">
          <ul className="list-disc pl-5 space-y-1">
            <li>Mostrar o catálogo da profissional e receber agendamentos.</li>
            <li>Organizar a agenda, as clientes e os relatórios da profissional.</li>
            <li>Mandar e-mails de acesso, de recuperação de senha e lembretes do teste grátis.</li>
            <li>Mandar avisos no celular da profissional (novos agendamentos, cancelamentos).</li>
            <li>Controlar a assinatura e o acesso ao app.</li>
            <li>Dar suporte e evitar abusos (por exemplo, limitar tentativas repetidas).</li>
          </ul>
          <p>Não vendemos dados e não usamos os dados das clientes para anúncios.</p>
        </Section>

        <Section title="5. Com quem compartilhamos">
          <p>Só com os serviços necessários para o app funcionar, cada um para a sua parte:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Vercel: hospedagem do site e do app.</li>
            <li>Supabase: banco de dados e login (servidores em São Paulo).</li>
            <li>Resend: envio dos e-mails de acesso, de senha e do teste grátis.</li>
            <li>Cakto: pagamento da assinatura.</li>
            <li>Google: login com Google, quando a profissional escolhe essa opção.</li>
            <li>Serviços de notificação do celular e do navegador (Google, Apple e outros): avisos no celular.</li>
            <li>Ferramentas de medição de uso, quando ativas, para entender como o site é usado e melhorá-lo.</li>
            <li>
              Meta (Facebook e Instagram): pixel de anúncios, só nas páginas de venda do LashAgenda e no
              pagamento pela Cakto, para medir os anúncios (visitas, prévias geradas, cliques para ativar,
              início do teste grátis e compras).
            </li>
          </ul>
          <p>
            O app da profissional, o catálogo e a página de agendamento não têm pixel de anúncio. Também
            podemos compartilhar dados quando a lei ou uma autoridade exigir.
          </p>
        </Section>

        <Section title="6. Cookies e dados no aparelho">
          <p>
            Usamos cookies e o armazenamento do navegador para manter o login, lembrar preferências (como as
            dicas do app já vistas) e fazer o app instalado funcionar. Sem eles, não dá para entrar no app.
          </p>
          <p>
            Nas páginas de venda, o pixel da Meta também usa cookies para medir os anúncios. Dá para limitar
            isso nas preferências de anúncios da sua conta da Meta ou bloqueando cookies de terceiros no
            navegador.
          </p>
          <p>
            Quando alguém chega por um anúncio, guardamos de qual campanha e anúncio veio e o código daquele
            clique, no navegador e junto da prévia ou do teste criado. Se a pessoa assinar, isso vai para a
            página de pagamento da Cakto, para sabermos qual anúncio funcionou.
          </p>
        </Section>

        <Section title="7. Por quanto tempo guardamos">
          <ul className="list-disc pl-5 space-y-1">
            <li>Dados da conta e do estúdio: enquanto a conta existir.</li>
            <li>Prévia do catálogo que não foi ativada: apagada automaticamente depois que vence.</li>
            <li>
              Teste grátis sem assinatura: apagado 30 dias depois do fim, com aviso por e-mail pelo menos 7 dias
              antes.
            </li>
            <li>
              Ao excluir a conta, apagamos o estúdio, as clientes, os agendamentos, as fichas e o login.
              Registros de pagamento podem ser mantidos pelo prazo exigido por lei.
            </li>
          </ul>
        </Section>

        <Section title="8. Segurança">
          <p>
            A conexão é sempre criptografada (https). Os dados ficam num banco acessado só pelo nosso
            servidor, e cada profissional só enxerga os dados do próprio estúdio.
          </p>
        </Section>

        <Section title="9. Seus direitos">
          <p>
            Pela LGPD, você pode pedir para saber quais dados temos, corrigir, apagar, levar para outro
            serviço e retirar uma autorização dada.
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>Profissional:</strong> boa parte pode ser feita no próprio app (Config); para o resto,
              fale com o nosso suporte.
            </li>
            <li>
              <strong>Cliente de uma profissional:</strong> fale primeiro com a profissional, que é quem cuida
              dos seus dados. Se precisar, fale também com o nosso suporte.
            </li>
          </ul>
        </Section>

        <Section title="10. Contato">
          <p>
            Dúvidas ou pedidos sobre dados:{' '}
            <a href={supportUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-rose-600 underline underline-offset-2">
              WhatsApp do suporte do LashAgenda
            </a>{' '}
            ou pelo e-mail{' '}
            <a href="mailto:doupsdigital@gmail.com" className="font-semibold text-rose-600 underline underline-offset-2">
              doupsdigital@gmail.com
            </a>
            .
          </p>
          <p>
            Se esta política mudar, a data no topo da página é atualizada.
          </p>
        </Section>
      </article>
    </main>
  );
}
