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

## Já feitas antes desta fase

As melhorias M1 a M4, anotadas durante o roteiro, estão no fim de
`docs/testes/ROTEIRO_TESTES_F14.md`: olhinho da senha, Meu negócio sem foto, busca de cliente
só ao digitar, Mês deitado. Entraram pelos PRs #7 a #10.
