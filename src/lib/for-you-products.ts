/** Vitrine "Para você" (parte 2 — docs/plano/PARTE2_PLANO_PRO.md, seção 6):
 *  outros produtos da dona, no menu lateral. Decidido com ela (2026-12-18): só
 *  os três produtos abaixo, o botão leva à página de vendas (nunca ao checkout
 *  direto) e o Pro não entra aqui. Vale para os dois planos. Nenhum pixel
 *  entra no LashAgenda: a tela só leva para fora.
 *  Arquivo puro — para mudar preço ou link, é só editar aqui. */

export interface ForYouProduct {
  key: 'manual-lash' | 'agenda-lotada' | 'lashbox';
  name: string;
  description: string;
  price: string;
  /** Página de vendas (sem o `utm`, que `forYouUrl` acrescenta). */
  url: string;
  /** Faixa do topo do card. */
  gradient: [string, string];
  tileBg: string;
  tileInk: string;
}

export const FOR_YOU_PRODUCTS: ForYouProduct[] = [
  {
    key: 'manual-lash',
    name: 'Manual da Lash Designer',
    description: '60 lições curtas, do primeiro fio à agenda cheia: técnicas, mapping, quanto cobrar e como conseguir clientes.',
    price: 'R$ 27',
    url: 'https://manualdalash.com.br/lp',
    gradient: ['#8A3F6F', '#E07A9B'],
    tileBg: '#FBE8EE',
    tileInk: '#B4466F',
  },
  {
    key: 'agenda-lotada',
    name: 'Agenda Lotada',
    description: '21 missões para conquistar clientes e encher a sua agenda.',
    price: 'R$ 37',
    url: 'https://www.agendalotada.com',
    gradient: ['#7A3A66', '#C9A15B'],
    tileBg: '#F6EBD3',
    tileInk: '#8A6A24',
  },
  {
    key: 'lashbox',
    name: 'LashBox',
    description: 'Artes, mensagens e vale-presentes prontos para o seu dia a dia.',
    price: 'R$ 19,90/mês',
    url: 'https://lashbox.app/lp',
    gradient: ['#5B2A4E', '#E07A9B'],
    tileBg: '#EDE1EA',
    tileInk: '#5B2A4E',
  },
];

/** Link com a origem marcada (`utm_source=lashagenda`), para a dona saber o que
 *  veio do app. */
export function forYouUrl(product: Pick<ForYouProduct, 'url'>): string {
  const sep = product.url.includes('?') ? '&' : '?';
  return `${product.url}${sep}utm_source=lashagenda&utm_medium=app&utm_campaign=para-voce`;
}
