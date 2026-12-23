/** Vitrine "Para você" (parte 2 — docs/plano/PARTE2_PLANO_PRO.md, seção 6):
 *  outros produtos da dona, no menu lateral e, desde 2026-12-23, um por vez
 *  no fim do Início (`for-you-pick.ts`). Decidido com ela (2026-12-18): só
 *  os três produtos abaixo, o botão leva à página de vendas (nunca ao checkout
 *  direto) e o Pro não entra aqui. Vale para os dois planos. Nenhum pixel
 *  entra no LashAgenda: a tela só leva para fora.
 *  Arquivo puro — para mudar preço ou link, é só editar aqui. */

export interface ForYouProduct {
  key: 'manual-lash' | 'agenda-lotada' | 'lashbox';
  name: string;
  description: string;
  price: string;
  /** Funcionando (compra, acesso e login)? `false` esconde o produto do menu,
   *  da tela e do cartão. A Agenda Lotada saiu em 2026-12-23: banco
   *  pausado, vai para outra conta do Supabase. */
  available: boolean;
  /** Página de vendas (sem o `utm`, que `forYouUrl` acrescenta). */
  url: string;
  /** Faixa do topo do card. */
  gradient: [string, string];
  tileBg: string;
  tileInk: string;
  /** Frase do cartão do Início. */
  pitch: string;
  /** Só o que a página de vendas do produto promete. */
  benefits: string[];
  /** Forma de pagamento, em uma frase. */
  terms: string;
  /** Telas reais do produto (`public/para-voce/`), nesta ordem na animação. */
  shots: { src: string; caption: string }[];
}

export const FOR_YOU_PRODUCTS: ForYouProduct[] = [
  {
    key: 'manual-lash',
    available: true,
    name: 'Manual da Lash Designer',
    description: '60 lições curtas, do primeiro fio à agenda cheia: técnicas, mapping, quanto cobrar e como conseguir clientes.',
    price: 'R$ 19,99',
    url: 'https://manualdalash.com.br/lp',
    gradient: ['#8A3F6F', '#E07A9B'],
    tileBg: '#FBE8EE',
    tileInk: '#B4466F',
    pitch: 'Dúvida de técnica ou de preço? Tenha tudo à mão',
    benefits: ['60 lições de 2 a 4 minutos, do primeiro fio à agenda cheia', 'Guia visual de fios e curvaturas para consultar na hora', 'Checklist do atendimento perfeito de bônus'],
    terms: 'Pagamento único, sem mensalidade.',
    shots: [
      { src: '/para-voce/manual-lash-1.webp', caption: 'Continue de onde parou' },
      { src: '/para-voce/manual-lash-2.webp', caption: 'Lições claras, com dicas e erros comuns' },
      { src: '/para-voce/manual-lash-3.webp', caption: 'Guia visual das curvaturas' },
    ],
  },
  {
    key: 'agenda-lotada',
    available: false,
    name: 'Agenda Lotada',
    description: '21 missões para conquistar clientes e encher a sua agenda.',
    price: 'R$ 37',
    url: 'https://www.agendalotada.com',
    gradient: ['#7A3A66', '#C9A15B'],
    tileBg: '#F6EBD3',
    tileInk: '#8A6A24',
    pitch: 'Quer ver sua agenda mais cheia?',
    benefits: ['21 missões de 10 a 15 minutos, com passo a passo', '63 mensagens prontas para WhatsApp e Instagram', 'SOS Agenda Vazia: 5 ações para as próximas 24 horas'],
    terms: 'Pagamento único, sem mensalidade.',
    shots: [
      { src: '/para-voce/agenda-lotada-1.webp', caption: 'Uma missão por dia, sem complicação' },
      { src: '/para-voce/agenda-lotada-2.webp', caption: 'Mensagens prontas: é só copiar' },
      { src: '/para-voce/agenda-lotada-3.webp', caption: 'Agenda vazia hoje? Comece por aqui' },
    ],
  },
  {
    key: 'lashbox',
    available: true,
    name: 'LashBox',
    description: 'Artes, mensagens e vale-presentes prontos para o seu dia a dia.',
    price: 'R$ 19,90/mês',
    url: 'https://lashbox.app/lp',
    gradient: ['#5B2A4E', '#E07A9B'],
    tileBg: '#EDE1EA',
    tileInk: '#5B2A4E',
    pitch: 'Artes e mensagens prontas para suas clientes',
    benefits: ['Artes com o nome do seu estúdio, prontas para postar', '70 mensagens prontas para as clientes', 'Uma sugestão do que postar a cada dia'],
    terms: 'Assinatura mensal, cancele quando quiser.',
    shots: [
      { src: '/para-voce/lashbox-1.webp', caption: 'Seu antes e depois vira arte' },
      { src: '/para-voce/lashbox-2.webp', caption: 'Sua tabela de valores, pronta para postar' },
      { src: '/para-voce/lashbox-3.webp', caption: 'Todo dia, uma ideia do que postar' },
    ],
  },
];

/** Só estes aparecem para as clientes. Nenhum: somem o menu, a tela e o cartão. */
export const FOR_YOU_AVAILABLE: ForYouProduct[] = FOR_YOU_PRODUCTS.filter((p) => p.available);

/** Link com a origem marcada (`utm_source=lashagenda`), para a dona saber o que
 *  veio do app: da tela do menu (`para-voce`) ou do cartão do Início. */
export function forYouUrl(product: Pick<ForYouProduct, 'url'>, from: 'para-voce' | 'inicio' = 'para-voce'): string {
  const sep = product.url.includes('?') ? '&' : '?';
  return `${product.url}${sep}utm_source=lashagenda&utm_medium=app&utm_campaign=${from}`;
}
