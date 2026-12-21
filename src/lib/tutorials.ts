/** Tutoriais animados do app (2026-12-21, pedido da dona): no lugar dos vídeos
 *  planejados no LashAgenda v1, animações curtas de cada funcionalidade,
 *  montadas com os componentes REAIS do app (ver `components/tutorials/`).
 *
 *  Regra (PLAYBOOK_IA.md, seção 4): mudança de UI/UX numa tela inclui conferir
 *  o tutorial dela — o visual acompanha sozinho, mas o roteiro (o que é tocado,
 *  em que ordem) pode precisar de ajuste. */

export type TutorialKey = 'editar-servico' | 'adicionar-servico' | 'horarios' | 'bloqueios' | 'aprovar' | 'divulgar-link' | 'instalar-avisos' | 'agendar-cliente' | 'concluir-falta' | 'remarcar-cancelar' | 'regras' | 'ficha' | 'fidelidade' | 'sinal';

export interface Tutorial {
  key: TutorialKey;
  title: string;
  description: string;
  /** Duração aproximada da animação, para o cartão. */
  seconds: number;
  /** Quantas etapas numeradas a cena tem (pontinhos de progresso). */
  steps: number;
  /** Botão "Fazer agora": leva para a tela da funcionalidade. */
  doLabel: string;
  doHref: (slug: string) => string;
  /** Recurso do Pro: fica na tela "Recursos Pro" (`/tutoriais/pro`), não na
   *  lista principal (2026-12-21, pedido da dona: mais limpo e com contexto). */
  pro?: boolean;
}

export const TUTORIALS: Tutorial[] = [
  {
    key: 'editar-servico',
    title: 'Editar um serviço',
    description: 'Trocar o nome, o preço e a foto de um serviço do catálogo.',
    seconds: 35,
    steps: 6,
    doLabel: 'Editar meu catálogo',
    doHref: (slug) => `/app/${slug}/catalogo`,
  },
  {
    key: 'adicionar-servico',
    title: 'Adicionar um serviço',
    description: 'Criar um serviço novo no catálogo, com nome, preço, duração e foto.',
    seconds: 40,
    steps: 7,
    doLabel: 'Abrir meu catálogo',
    doHref: (slug) => `/app/${slug}/catalogo`,
  },
  {
    key: 'horarios',
    title: 'Horários de atendimento',
    description: 'Escolher os dias e horários em que você atende, com pausa para o almoço.',
    seconds: 32,
    steps: 5,
    doLabel: 'Ajustar meus horários',
    doHref: (slug) => `/app/${slug}/config#horarios`,
  },
  {
    key: 'bloqueios',
    title: 'Bloquear um horário ou folga',
    description: 'Trancar um dia de folga, férias ou só algumas horas, para ninguém agendar.',
    seconds: 36,
    steps: 7,
    doLabel: 'Criar um bloqueio',
    doHref: (slug) => `/app/${slug}/config#bloqueios`,
  },
  {
    key: 'aprovar',
    title: 'Aprovar um agendamento',
    description: 'Confirmar um pedido de horário e avisar a cliente no WhatsApp.',
    seconds: 23,
    steps: 4,
    doLabel: 'Ver meus pedidos',
    doHref: (slug) => `/app/${slug}/agenda#pendentes`,
  },
  {
    key: 'divulgar-link',
    title: 'Divulgar o seu link',
    description: 'Copiar o link pelo Início ou pela Config, mandar no WhatsApp e usar o QR code no estúdio.',
    seconds: 28,
    steps: 4,
    doLabel: 'Ver meu link',
    doHref: (slug) => `/app/${slug}/config#link`,
  },
  {
    key: 'instalar-avisos',
    title: 'Instalar o app e ligar os avisos',
    description: 'Colocar o LashAgenda na tela do celular e receber um aviso a cada agendamento.',
    seconds: 37,
    steps: 6,
    doLabel: 'Ligar meus avisos',
    doHref: (slug) => `/app/${slug}/config#notificacoes`,
  },
  {
    key: 'agendar-cliente',
    title: 'Agendar uma cliente',
    description: 'Colocar na Agenda um horário marcado pelo WhatsApp ou no estúdio, até para cliente nova.',
    seconds: 39,
    steps: 7,
    doLabel: 'Abrir minha Agenda',
    doHref: (slug) => `/app/${slug}/agenda`,
  },
  {
    key: 'concluir-falta',
    title: 'Concluir atendimento ou marcar falta',
    description: 'Marcar que a cliente veio (com o valor recebido) ou que faltou, e desfazer um engano.',
    seconds: 43,
    steps: 6,
    doLabel: 'Abrir minha Agenda',
    doHref: (slug) => `/app/${slug}/agenda`,
  },
  {
    key: 'remarcar-cancelar',
    title: 'Remarcar ou cancelar',
    description: 'Mudar o horário de uma cliente ou desmarcar, avisando pelo WhatsApp.',
    seconds: 41,
    steps: 6,
    doLabel: 'Abrir minha Agenda',
    doHref: (slug) => `/app/${slug}/agenda`,
  },
  {
    key: 'regras',
    title: 'Regras de agendamento',
    description: 'Decidir se você confirma cada pedido, a antecedência, até quando ela cancela e o recado depois de agendar.',
    seconds: 43,
    steps: 7,
    doLabel: 'Ajustar minhas regras',
    doHref: (slug) => `/app/${slug}/config#regras`,
  },
  {
    key: 'ficha',
    title: 'Ficha da cliente',
    description: 'Guardar a técnica que você usa em cada cliente e, com a autorização dela, os cuidados de saúde.',
    seconds: 49,
    steps: 6,
    doLabel: 'Abrir minhas clientes',
    doHref: (slug) => `/app/${slug}/clientes`,
    pro: true,
  },
  {
    key: 'fidelidade',
    title: 'Cartão fidelidade',
    description: 'Ligar o cartão, escolher a meta, o prêmio e os serviços que contam, e marcar quando ela usar o prêmio.',
    seconds: 46,
    steps: 7,
    doLabel: 'Ligar meu cartão fidelidade',
    doHref: (slug) => `/app/${slug}/config#fidelidade`,
    pro: true,
  },
  {
    key: 'sinal',
    title: 'Sinal contra falta',
    description: 'Pedir um sinal por Pix para garantir o horário e marcar "Sinal recebido" na Agenda.',
    seconds: 47,
    steps: 7,
    doLabel: 'Ligar o sinal',
    doHref: (slug) => `/app/${slug}/config#sinal`,
    pro: true,
  },
];

/** Grupos da lista principal (2026-12-21, pedido da dona: eram cartões
 *  demais). Por momento de uso; "Comece por aqui" primeiro. Tutorial básico
 *  que não estiver em nenhum grupo cai em "Mais tutoriais" no fim — nunca
 *  some da lista. */
export const TUTORIAL_SECTIONS: { title: string; keys: TutorialKey[] }[] = [
  { title: 'Comece por aqui', keys: ['instalar-avisos', 'divulgar-link'] },
  { title: 'Seu catálogo', keys: ['editar-servico', 'adicionar-servico'] },
  { title: 'Agenda do dia a dia', keys: ['aprovar', 'agendar-cliente', 'concluir-falta', 'remarcar-cancelar'] },
  { title: 'Organizar sua agenda', keys: ['horarios', 'bloqueios', 'regras'] },
];

export function findTutorial(key: string | null | undefined): Tutorial | undefined {
  return TUTORIALS.find((t) => t.key === key);
}
