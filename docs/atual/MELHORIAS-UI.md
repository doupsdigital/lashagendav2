# Melhorias de UI/UX (fase pós-testes)

Depois do roteiro F14 (funcionalidades e regras de negócio conferidas em produção), a dona
passa pelo app e aponta o que quer mudar de **UI/UX**: cores, textos, layout e fluxos. Esta fase
vem **antes da F15**, porque a F15 (landing, pixel, campanha) depende do visual final.

## Como funciona

1. A dona descreve a melhoria. O agente anota aqui como **"a fazer"**, com um número (U1, U2…).
2. O agente implementa no local e roda `tsc`, a integridade e o `npm test`. Depois relata e passa
   o link local para ela testar.
3. Quando ela der **ok no teste local**, o agente sobe direto para a `desenv` e entrega o PR
   `desenv → main` pronto (título e descrição), no mesmo passo, sem perguntar de novo.
4. Ela faz o merge e testa em produção. O agente marca aqui como **feito** e anota o PR.

Regras de sempre: uma melhoria por vez (salvo quando ela pedir várias juntas); nada de saúde fora
do app; `legacy/` só leitura; nunca push/merge na `main`.

## Lista

| # | Onde | O que mudar | Situação | PR |
|---|---|---|---|---|
| U1 | Página de vendas (oferta, passos, FAQ), Meu plano no app, admin, aviso do Telegram | Mensal deixa de ser "só no cartão": "Mensal no cartão ou Pix", botão "ATIVAR MENSAL"; FAQ e passo da página dizem cartão ou Pix; Meu plano sem "no cartão"; aviso de renovação recusada sem "cartão". Decisão de produto atualizada. Na Cakto o Mensal já aceita cartão e Pix. | feito e conferido em produção (2026-12-04) | #14 |
| U2 | Acessibilidade (revisão da skill web-design-guidelines) | Dispensada pela dona: neste projeto não vamos aplicar os itens de acessibilidade; o zoom continua bloqueado. | não será feita | — |
| U3 | Início do app | Novo arranjo feito com a skill frontend-design: topo "seu dia" (saudação, data, próxima cliente com horário grande, resto do dia, Agendar / Trancar horário) como único destaque; números num cartão só, com "Ver relatórios"; "Seu catálogo" junta Ver, Editar e Copiar link; títulos sem maiúsculas. Paleta e fontes mantidas. | descartada (2026-12-04): a dona viu no local e não gostou; código desfeito | — |
| U4 | App da profissional inteiro (começando pelo Início) | Paleta igual à do StudioMenu: fundo cinza claro em vez de creme, rosa em vez de vinho, bordas cinza. A barra do app instalado e o tour guiado também mudam. Página de vendas, catálogo público e e-mails ficam como estão. Teste tela por tela, começando pelo Início. Junto: os títulos em negrito estavam "estourados" no computador (a Fraunces só era baixada até o peso médio e o navegador inventava o negrito; vinha assim do StudioMenu); agora o negrito de verdade é baixado. | ok no local (2026-12-10); aguardando merge e teste em produção | — |
| U5 | Barra de baixo do app | Cinco posições, duas de cada lado: Início, Clientes, Agenda (redondo no meio), Catálogo (lápis, abre o editor) e Config. Antes o lado direito tinha só Config e a barra ficava torta. | ok no local (2026-12-10); aguardando merge e teste em produção | — |
| U6 | Início do app (limpeza, parte 1) | Sai o card amarelo "agendamentos aguardando você" (os pendentes continuam na Agenda). No lugar dele, no topo, entra a Agenda de hoje, que antes ficava mais abaixo; ela sempre começa fechada, mostrando só o título e quantos horários tem, e abre ao tocar. O balão do tour sobre os pendentes saiu junto. Também saem os botões "Novo agendamento" e "Trancar horário" do Início: eles já existem na Agenda, que é onde fazem sentido. O quadrado "Clientes novas no mês" vira o quadrado "Relatórios" (mesmo estilo, ícone de gráfico, abre os relatórios) e o botão comprido "Ver relatórios" sai. A faixa da Agenda de hoje fica no rosa do "Visualizar catálogo" (lista aberta em fundo branco). O quadrado "Agendamentos hoje" (repetia o número da faixa) vira "Aguardando você": quantos pendentes há, amarelo quando tem algum, abre a Agenda nos pendentes. | ok no local (2026-12-10); aguardando merge e teste em produção | — |
| U7 | Config (Regras de agendamento e revisão da tela toda) | Seção mais simples e fácil de ler: cada regra separada por uma linha fina. Antecedência, dias à frente e cancelamento com 4 opções cada, numa linha só (Sem mínimo, 1h, 2h, 1 dia · 15, 30, 60, 90 dias · Até a hora, 2h antes, 1 dia antes, 2 dias antes), títulos em forma de pergunta e explicações curtas. Quem já tinha um valor que saiu da lista continua vendo ele marcado; nada muda no banco. Revisão de consistência em todas as seções da Config: títulos dos campos em negrito escuro (antes em Meu negócio, Meu link e Bloqueios eram cinza e finos), explicações em cinza do mesmo tamanho, campos e botões da mesma altura, mensagens de erro na mesma cor, subtítulos de Notificações e Minha conta no mesmo estilo dos outros, botão Cancelar igual em todo lugar e "Salvo" com o mesmo sinal de certo. | ok no local (2026-12-10); aguardando merge e teste em produção | — |

## Já feitas antes desta fase

As melhorias M1 a M4, anotadas durante o roteiro, estão no fim de
`docs/testes/ROTEIRO_TESTES_F14.md`: olhinho da senha, Meu negócio sem foto, busca de cliente
só ao digitar, Mês deitado. Entraram pelos PRs #7 a #10.
