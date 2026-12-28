'use client';

import React, { useState } from 'react';
import { PLANOS_NA_PAGINA } from '@/lib/planos-na-pagina';
import { TESTE_GRATIS_ATIVO } from '@/lib/teste-gratis';

/** Enxugadas para 5 em 2026-12-21 (pedido da dona: estava cheio). Saíram
 *  as que a própria página já responde: como editar (dobra de edição), como
 *  fico sabendo (seção do App, aviso no celular), anual × mensal (cartões
 *  dos planos). "E se eu não ativar a prévia?" e "O link muda?" viraram uma
 *  só ("E a prévia que eu criei?"). */
const ALL_ITEMS = [
  {
    q: 'Minha cliente precisa baixar algum aplicativo?',
    a: 'Não. O catálogo abre direto no navegador do celular dela, pelo link, na hora.',
  },
  {
    q: 'Preciso aprovar cada agendamento?',
    a: 'Você escolhe. Pode confirmar cada pedido na sua agenda, com um toque, ou deixar que o horário já fique confirmado assim que a cliente agenda. Dá para trocar quando quiser.',
  },
  {
    q: 'A cliente consegue desmarcar sozinha?',
    a: 'Consegue. Ela recebe o link do agendamento e pode cancelar por ali, até o prazo que você definir (por exemplo, 24 horas antes). Depois do prazo, ela precisa falar com você.',
  },
  ...(TESTE_GRATIS_ATIVO
    ? [
        {
          q: 'Como funciona o teste grátis?',
          a: 'Você usa por 7 dias, sem cartão: seu catálogo fica no ar e suas clientes já agendam. No fim, você só paga se decidir assinar. Se gostar, é só assinar pelo app, e se assinar antes do fim os dias que faltam são somados.',
        },
      ]
    : []),
  {
    q: 'E a prévia que eu criei?',
    a: 'Ela fica guardada por 24 horas. Se você ' + (TESTE_GRATIS_ATIVO ? 'assinar ou começar o teste' : 'ativar') + ' nesse tempo, ela vira o seu catálogo de verdade, com o mesmo link (seunome.lashagenda.com). Depois disso ela é apagada, e você pode criar outra de graça quando quiser.',
  },
  {
    q: 'E se eu não gostar?',
    a: 'Você tem 30 dias de garantia. Use com suas clientes de verdade e, se não gostar, peça o reembolso em até 30 dias depois da compra, pelo WhatsApp de ajuda. Devolvemos 100% do seu dinheiro, sem perguntas.',
  },
  {
    q: 'Como eu cancelo o plano mensal?',
    a: 'Quando quiser, sem multa e sem fidelidade. Você mesma cancela pelo seu app (ou no portal de assinaturas da Cakto, com o e-mail da compra), e seu catálogo continua no ar até o fim do mês que você já pagou.',
  },
];

/** Sem o Mensal na página (teste `plano-anual`), sai a dúvida de cancelar o mensal. */
const ITEMS = PLANOS_NA_PAGINA === 'plano-anual'
  ? ALL_ITEMS.filter((item) => !item.q.includes('plano mensal'))
  : ALL_ITEMS;

/** Dúvidas da página `/lash` (2026-11-17), focadas no autosserviço. Mesmas
 *  classes visuais do `FaqSection` da página `/`, conteúdo próprio. */
export const SelfServeFaq: React.FC = () => {
  const [open, setOpen] = useState<number | null>(null);

  return (
    <section className="lp-faq-section" id="faq">
      <div className="lp-faq-header-band">
        <div className="lp-container">
          <div className="lp-section-header" data-reveal>
            <p className="lp-section-kicker">Tire suas dúvidas</p>
            <h2 className="lp-section-title">Perguntas frequentes</h2>
          </div>
        </div>
      </div>
      <div className="lp-container">
        <div className="lp-faq-list">
          {ITEMS.map((item, i) => {
            const isOpen = open === i;
            return (
              // Sem `data-reveal` (2026-12-27): no navegador do Instagram o
              // aviso de "entrou na tela" chega atrasado e, no replay do
              // PostHog, as perguntas ficavam invisíveis (ela tocava no vazio).
              <div key={i} className={`lp-faq-item ${isOpen ? 'is-open' : ''}`}>
                <button type="button" className="lp-faq-question" onClick={() => setOpen(isOpen ? null : i)} aria-expanded={isOpen}>
                  <span className="lp-faq-question-text">{item.q}</span>
                  <span className="lp-faq-icon">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="6 9 12 15 18 9" />
                    </svg>
                  </span>
                </button>
                <div className="lp-faq-answer">
                  <div className="lp-faq-answer-inner">
                    <p>{item.a}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
