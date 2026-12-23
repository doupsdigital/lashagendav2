# Parte 2 — Plano Pro e vitrine de produtos

> Conversa com a dona em **2026-12-17**. No mesmo dia ela pediu para **começar já** a separar o
> básico do Pro: **ficha + relatórios no Pro, compra do Pro e menu lateral estão implementados**
> (seção 11). Os recursos novos do Pro (A, B, D, H) e a vitrine ainda não.
> Complementa o `BACKLOG_FUTURO.md` (o item 6 de lá, "Plano superior", agora é este documento).

---

## 1. Objetivo

Aumentar o valor do produto e a receita com um **plano Pro**, mais caro, mantendo o plano de
entrada (**R$ 24,90/mês**, que pode subir ou descer conforme os anúncios) **simples e limpo**.

**A história do Pro:** *"o Pro faz a cliente voltar e não faltar"*. Essa frase pode ir para
anúncio e landing — não toca em saúde (regra da seção 5 de `DECISOES_DE_PRODUTO.md`).

O catálogo público não muda. A evolução é no **app da profissional**.

O produto é **só para lash solo**: estúdio com várias profissionais está **fora de cogitação**.

---

## 2. Referência: o que o LashAgenda v1 vendia

| Plano v1 | Preço | O que tinha |
|---|---|---|
| Agenda | R$ 69,90 | agendamento online, portal da cliente, clientes e serviços, confirmação manual ou automática |
| Premium | R$ 99,90 | tudo do Agenda + ficha de anamnese, relatórios completos, histórico de atendimentos, suporte prioritário |

Fonte: `legacy/lashagenda-v1/src/pages/profissional/Faturamento.tsx` e `UpgradeModal.tsx`.
No v2 tudo isso entrou no plano único; com o Pro, a ficha e os relatórios voltam a ser do plano
mais caro.

---

## 3. O que fica em cada plano (decidido)

| Recurso | Básico (R$ 24,90) | Pro |
|---|---|---|
| Catálogo, agendamento, agenda, clientes (cadastro, histórico, faltas), avisos no celular | ✅ | ✅ |
| **Ficha da cliente** (ficha técnica + saúde e cuidados) | 🔒 | ✅ |
| **Relatórios** | 🔒 | ✅ — "poucas vão usar; o plano de entrada fica mais limpo" |
| A. Lembrete de manutenção | — | ⏸ talvez no futuro (seção 7) |
| B. Clientes sumidas | — | ⏸ talvez no futuro (seção 7) |
| **D. Sinal contra falta** (opcional, ela liga se quiser) | 🔒 | ✅ |
| **H. Cartão fidelidade** | 🔒 | ✅ |
| Vitrine "Para você" (seção 6) | ✅ | ✅ |

**Ordem de implementação (revista em 2026-12-18):** ficha + relatórios (feito) → **D** → **H** →
vitrine "Para você" (seção 6). A e B saíram do Pro: a dona achou que seriam pouco necessários e
foram para "Talvez no futuro" (seção 7).

**Preço do Pro (decidido em 2026-12-17):** **R$ 39,90/mês**, só mensal (assinatura na Cakto,
cartão ou Pix). Sem anual por enquanto. Vendido **só dentro do app** nesta etapa: a ficha não pode
aparecer fora do app (regra de saúde); landing, criativos e imagens de venda do Pro só mudam quando
entrarem os recursos que podem ser anunciados (A, B, D, H).

---

## 4. Os recursos do Pro

**"Sem WhatsApp"** nesta conversa significa **sem integração/API de WhatsApp** (mensagem automática,
custo por mensagem). Botão que abre o WhatsApp da cliente com mensagem pronta é **bem-vindo**.

### A. Lembrete de manutenção — ⏸ movido para "Talvez no futuro" (2026-12-18)
- No Início, a lista **"Para chamar hoje"**: "Maria · 18 dias desde a última manutenção".
- Botão que abre o **WhatsApp da cliente com a mensagem pronta** (ex.: "Oi, Maria! Já faz 18 dias
  da sua manutenção, vamos marcar?" + link do catálogo). Facilitar ao máximo.
- Cada serviço ganha o campo **"retorno a cada X dias"** (ex.: manutenção a cada 20 dias).
- Calculado a partir do último atendimento concluído da cliente (o histórico já existe).
- Marcar "já chamei" para sair da lista.

### B. Clientes sumidas — ⏸ movido para "Talvez no futuro" (2026-12-18)
- Lista de quem não volta há mais de X dias (X configurável, ex.: 45).
- Mesmo botão de **WhatsApp com mensagem pronta** para reconquistar.

### D. Sinal contra falta — complexidade média
- **Desligado por padrão.** Em Configurações: "Pedir sinal", valor (R$ ou %) e chave Pix.
- O agendamento da cliente **não muda**: mesmas telas. Só a tela final diz "Horário reservado —
  envie o sinal de R$ X para garantir", com a chave Pix e botão de copiar.
- No app, o agendamento fica **"aguardando sinal"**; ela toca em **"Sinal recebido"** e vira
  confirmado. Reaproveita o fluxo do modo "com aprovação" que já existe.
- **Sem cobrança automática** (o app não confere o Pix; ela confirma). Cobrança Pix integrada
  seria complexidade alta e fica fora.
- Origem: uma lead pediu isso numa venda do StudioMenu. A dona não é fã — por isso é opcional.
- **Decidido na implementação (2026-12-18)** — ver seção 12.

### H. Cartão fidelidade — complexidade média — precisa ser MUITO fácil
- Uma configuração só: "A cada **[10]** atendimentos, a cliente ganha **[texto livre]**".
- O app **conta sozinho** os atendimentos concluídos — nada a marcar a mais.
- No perfil da cliente: cartão de selos (●●●●●●○○○○, "faltam 4").
- Quando completa: aviso "🎁 Ganhou o prêmio" no agendamento dela na Agenda e botão
  "Prêmio usado", que zera o cartão.
- **Implementado em 2026-12-18** — decisões e detalhes na seção 13.

---

## 5. Tirar a ficha do plano básico — impacto na seção "Clientes"

O resto de Clientes (cadastro, busca, perfil, histórico, faltas, botão de WhatsApp) não muda.

| Onde | Hoje | No básico |
|---|---|---|
| Perfil da cliente | Card "Ficha da cliente" (resumo técnica/saúde) | Card com cadeado e "Disponível no Pro" (vitrine do upgrade) |
| Lista de clientes | Filtros "Sem ficha"/"Com atenção" e o ⚠ | Somem |
| Agenda (detalhe do agendamento) | Resumo da ficha e pontos de atenção | Some (ou uma linha "Ficha da cliente · Pro") |
| Página da ficha e rotas da API (`/api/professional/clients/[id]/ficha…`) | Abertas | **Bloqueadas no servidor**, não só escondidas |

- Fichas existentes **nunca são apagadas**: quem sai do Pro fica com elas guardadas e bloqueadas;
  ao voltar, reaparecem.
- A landing **não promete a ficha** (conferido em 2026-12-17: fala só em "histórico de cada
  cliente", que fica no básico). Não precisa mudar.
- A ficha só pode ser **vendida dentro do app** (regra de saúde): o anúncio do Pro usa a história
  da seção 1, nunca a ficha.

---

## 6. Vitrine "Para você" (outros produtos da dona)

> **Atualização 2026-12-23:** além do menu, um cartão no fim do Início oferece um produto por vez, depois dos primeiros
> passos, e abre um painel com telas reais. "Para você" também entrou na barra de baixo (Clientes virou cartão no
> Início). Menu, tela e cartão só mostram produto com `available: true`: Manual da Lash (R$ 19,99) e LashBox ligados,
> Agenda Lotada desligada até ir para a conta nova do Supabase.

- Tela dentro do app (no menu ou em Configurações — **não** na barra de baixo) com cards dos outros
  produtos: **Manual da Lash** (R$ 27), **Agenda Lotada** (R$ 37), **LashBox** (R$ 19,90/mês) e o
  **LashAgenda Pro** em destaque, quando existir.
- Cada card: nome, descrição, preço e botão para a página de vendas **ou** direto para o checkout
  (com o e-mail dela já preenchido, quando a plataforma deixar).
- Modelo pronto: a aba **"Para você"** do Manual da Lash (`Downloads/manual-lash/src/screens/ForYou.tsx`
  e `FOR_YOU_PRODUCTS` em `src/lib/config.ts`). Lá o LashBox ainda aparece a R$ 22,90 — está
  desatualizado (hoje R$ 19,90).
- No começo, mostra todos os produtos (marcar "você já tem" exigiria consultar Kiwify/Cakto de
  outros projetos — bem mais trabalho).
- Só leva para fora do app: **nenhum pixel entra no LashAgenda** (regra de saúde respeitada).
- Complexidade **baixa** (tela com cards e links, sem banco novo). Vale para os dois planos.
- **Implementado e em produção desde 2026-12-18** (conferido no `doniteste`). Decisões da dona: só **Manual da Lash** (R$ 27,
  `manualdalash.com.br/lp`), **Agenda Lotada** (R$ 37, `agendalotada.com`) e **LashBox**
  (R$ 19,90/mês, `lashbox.app/lp`) — o Pro **não** entra; **só no menu lateral** (grupo "Mais para
  você" → "Para você", tela `/app/<slug>/para-voce`); botão **"Conhecer"** leva à página de vendas
  (nunca ao checkout) com `utm_source=lashagenda&utm_medium=app&utm_campaign=para-voce`. Preços e
  links em `src/lib/for-you-products.ts`.

---

## 7. Talvez no futuro

- **A. Lembrete de manutenção e B. Clientes sumidas** (descritos na seção 4): tirados do Pro em
  2026-12-18 — a dona achou que seriam pouco necessários. Chegaram a ser programados e foram
  revertidos antes de qualquer commit (desenho pronto: prazo de retorno em cada serviço, "já chamei",
  prazo de sumida no estúdio; listas no Início e numa tela "Para chamar", botão de WhatsApp com
  mensagem pronta).
- **I. Lista de espera:** a cliente entra na fila de um dia cheio; se vagar, a profissional é
  avisada. Só se não deixar o app pesado demais.
- **G. Fotos de cada atendimento** no histórico da cliente (e no catálogo como portfólio): só
  quando o produto escalar e compensar pagar um plano maior do Supabase (armazenamento).

## 8. Descartado

- Financeiro (despesas, lucro, meta) e avaliações de clientes (ideias E e F).
- Qualquer coisa com **integração/API de WhatsApp** (lembrete automático, envio sem a profissional
  tocar), por enquanto.
- Estúdio com várias profissionais (K): o produto é para lash solo.

---

## 9. Como fica a parte técnica (para quando for implementar)

- A regra central já existe: `studioHasFeature` em `src/lib/studio-access.ts`, com os recursos
  `client_records` e `reports`. Hoje sempre devolve `true`; com o Pro, passa a olhar o plano do
  estúdio. Os recursos novos (A, B, D, H) entram nessa mesma lista.
- Novo campo de plano no estúdio (básico/pro), novo(s) produto(s) Pro na Cakto e o webhook
  reconhecendo o produto Pro (`CAKTO_PRODUCT_MAP`).
- Upgrade de quem já paga o Mensal: a Cakto não faz cálculo proporcional — definir o caminho
  (ex.: assinar o Pro e cancelar o básico) quando for implementar.
- Telas bloqueadas mostram o recurso com cadeado e o botão de upgrade (é onde o Pro é vendido).

---

## 10. Assinantes atuais (registro de 2026-12-17)

**Ainda não há nenhuma assinante paga.** Por isso, ao implementar o Pro, **não é preciso** cuidar
de quem já tinha a ficha ou os relatórios no plano de R$ 24,90 (manter acesso, migrar dados, avisar).

👉 **Quando a primeira assinante entrar, a dona avisa e este item é atualizado.** A partir daí,
toda mudança de plano precisa levar em conta quem já paga.

---

## 11. Implementação (2026-12-17)

Feita em etapas, cada uma testada pela dona e subida para a `desenv`. **Produção só no fim,
tudo junto.**

| Etapa | O que é | Status |
|---|---|---|
| P1 | Campos `pro_until`, `manual_pro`, `pro_subscription_ref` (`docs/migrations/20261217_plano_pro.sql`); regra `hasProAccess`/`studioHasFeature` em `src/lib/studio-access.ts`; "Pro à mão" no admin | ✅ dev (SQL rodado no dev) |
| P2 | Cadeados: ficha (página e API bloqueadas no servidor; retirar a autorização continua liberado — LGPD), relatórios, filtros da lista, resumo na Agenda, quadrinho do Início; tela de venda `ProUpgrade` | ✅ |
| P3 | Compra pela Cakto: produto `pro_mensal` no `CAKTO_PRODUCT_MAP`, ramo do Pro no webhook, avisos do Telegram, card "Meu plano", tela `/app/<slug>/pro`, "+ 1 mês Pro" e números do admin | ✅ |
| Menu | Menu lateral ☰ (ver abaixo) | ✅ |
| P4 | Cakto (produto "LashAgenda Pro") e Vercel (`NEXT_PUBLIC_CAKTO_CHECKOUT_PRO_MENSAL` + `…:pro_mensal` no `CAKTO_PRODUCT_MAP`), compra-teste com reembolso | ✅ produto `70f6ffc5-…` (R$ 39,90), obrigado em `/pro-ativado` (página criada nesta etapa), marcado no webhook de produção; imagens do checkout com o selo PRO; variáveis na Vercel (Production) |
| P5 | Landing: o slide "Quanto você faturou" mostrava a tela de Relatórios; agora mostra o **Início** (quadrinhos "Faturado hoje/no mês", do básico), texto "Hoje e no mês, sem fazer conta."; documentação | ✅ |
| Produção | SQL no Supabase de **produção** antes do merge → PR `desenv`→`main` → conferir no `doniteste` | ✅ 2026-12-17: SQL rodado, **PR #22**, telas conferidas no `doniteste`; compra-teste real a R$ 5,00 pelo app → Pro ligou (sck certo, `pro_subscription_ref` gravado) → reembolso cortou o Pro na hora (a Cakto mandou também `subscription_canceled`) → `doniteste` acertado à mão e preço de volta a R$ 39,90 |

**Como a compra funciona (regras do webhook, `src/lib/cakto-rules.ts`):**
- O Pro guarda a própria data (`pro_until`), separada do básico (`paid_until`). Comprar ou renovar o
  Pro soma 1 mês ao Pro **e** leva o `paid_until` no mínimo até a mesma data (o Pro inclui o básico).
- Cancelou o Pro: usa até `pro_until`. Reembolso/chargeback do Pro: corta **só o Pro** na hora; o
  básico fica como está e o Telegram pede para conferir à mão.
- Evento do básico com o Pro pago valendo (ex.: ela cancelou o Mensal depois de passar pro Pro):
  o acesso não muda; reembolso do básico deixa o acesso até o fim do Pro.
- O Pro é comprado com o `sck` do estúdio. Sem achar o estúdio, **não cria catálogo** (diferente
  do básico): vira erro no Telegram e a dona ativa pelo "+ 1 mês Pro" do admin.
- **Upgrade de quem paga o Mensal:** a Cakto não troca de plano nem faz proporcional. Ela assina o
  Pro e **a dona cancela o Mensal dela na Cakto** — o aviso de venda do Pro no Telegram lembra disso,
  e a tela do Pro promete: "Já paga o Mensal? A gente cancela ele pra você: você não paga os dois."
  Quem tem o Anual: o aviso mostra até quando ele vai, para combinar reembolso proporcional se ela quiser.
- "Pro à mão" (`manual_pro`) libera o Pro sem pagamento (testes, cortesia); não conta nas pagantes.

**Menu lateral (decidido com a dona em 2026-12-17):** botão ☰ no topo de todas as telas com a barra
de título (some na prévia, igual à barra de baixo), gaveta pela esquerda como no v1
(`src/components/app-shell/AppSideMenu.tsx`). No topo, o destaque do **LashAgenda Pro** (chamada
para quem não tem, "Ativo" para quem tem). Grupos: **Principais** (Início, Agenda, Clientes, Editar
catálogo, Configurações), **Seu negócio** (Relatórios com 🔒 Pro, Ver meu catálogo, Meu link e QR
Code, Primeiros passos), **Plano** (Meu plano — só assinatura Cakto) e **Ajuda** (Suporte, Minha
conta e sair — abrem a Config na seção). É onde entram depois a vitrine "Para você", "Para chamar"
(A/B) e a fidelidade (H).

**Ajuste feito (2026-12-18):** um `subscription_canceled` do Pro que chega **depois** do reembolso
(ou com o Pro já vencido) agora é **ignorado** pelo webhook — antes marcava `plan_status = canceled` e
o card "Meu plano" de quem ainda paga o básico diria "cancelada" sem motivo. Cancelamento com o Pro
pago valendo continua igual (usa até `pro_until`).

---

## 12. Sinal contra falta (D) — implementado em 2026-12-18

Decisões da dona:
- **Só valor fixo em R$** (sem %). Até R$ 5.000. Chave Pix obrigatória ao ligar.
- **Vale nos dois modos** (automático e com aprovação): todo agendamento feito **pela cliente no
  catálogo** entra como `pending` "aguardando sinal". Os que a profissional marca na Agenda **não**
  pedem sinal. Sem Pro valendo, o app para de pedir sozinho.
- **Sem cancelamento automático:** o horário fica esperando até ela tocar em **"Sinal recebido"**
  (vira confirmado e grava `deposit_paid_at`) ou **"Recusar"** (libera o horário). O prazo (1h, 2h,
  6h ou 1 dia) é **só um aviso** para a cliente.
- Tela final do agendamento e página do agendamento da cliente: valor, chave Pix com **Copiar
  chave** e botão **"Enviar comprovante no WhatsApp"** (mensagem pronta para o WhatsApp do estúdio).
- Ao confirmar avisando pelo WhatsApp, a mensagem ganha "💰 Sinal de R$ X recebido".

Técnico:
- SQL `docs/migrations/20261218_sinal.sql`: `studios.deposit_enabled/deposit_amount/deposit_pix_key/
  deposit_deadline_hours` e `appointments.deposit_amount/deposit_paid_at` (o valor fica gravado no
  agendamento, então mudar a configuração não altera os antigos). **Rodado no dev e na produção em
  2026-12-18; em produção desde 2026-12-18** (merge `desenv`→`main`, conferido no `doniteste`).
- Regras puras em `src/lib/scheduling/deposit.ts` (testes em `scripts/test-deposit.mjs`); salvar em
  `PUT /api/professional/deposit` (exige Pro); seção "Sinal contra falta" em Configurações
  (`#sinal`, `src/components/config/DepositSection.tsx`); recurso `'deposit'` em `PRO_FEATURES`.

---

## 13. Cartão fidelidade (H) — implementado em 2026-12-18

Decisões da dona:
- **Só contam os serviços que a profissional marcar** (Configurações → Cartão fidelidade). 1 selo
  por atendimento **concluído** que tenha algum serviço marcado (dois serviços marcados no mesmo
  atendimento = 1 selo). Serviço novo não conta sozinho: ela volta e marca.
- **Conta só a partir do dia em que ligou** (desde a meia-noite de São Paulo daquele dia, para os
  atendimentos da manhã concluídos depois também contarem). Todas começam do zero. A data
  (`loyalty_started_at`) é gravada na primeira vez e não muda ao desligar/religar.
- Meta de 3 a 30 atendimentos (padrão 10) e prêmio em texto livre (até 60 letras).
- **A cliente vê o cartão** na página do agendamento dela (bolinhas e "faltam N para você ganhar…").
- Completou: 🎁 ao lado do nome na Agenda, cartão dourado no perfil e no detalhe do agendamento,
  botão **"Prêmio usado"** (confirmação na própria tela). Usar soma a meta em
  `clients.loyalty_used`; o que passou da meta continua valendo no cartão novo. A gravação confere
  o valor antigo (dois toques não trocam duas vezes).
- Sem o Pro valendo, o cartão some de tudo (os dados ficam guardados).

Técnico:
- SQL `docs/migrations/20261218_fidelidade.sql`: `studios.loyalty_enabled/loyalty_goal/
  loyalty_reward/loyalty_service_ids/loyalty_started_at` e `clients.loyalty_used`. **Rodado no dev e na produção
  em 2026-12-18; em produção desde 2026-12-18** (PR #24, conferido no `doniteste`).
- Regras puras em `src/lib/clients/loyalty.ts` (testes em `scripts/test-loyalty.mjs`); contagem e
  "Prêmio usado" em `src/lib/clients/loyalty-service.ts`; rotas `PUT /api/professional/loyalty` e
  `POST /api/professional/loyalty/redeem` (exigem Pro); seção `#fidelidade` em Configurações
  (`src/components/config/LoyaltySection.tsx`); cartão `src/components/clients/LoyaltyStampCard.tsx`;
  recurso `'loyalty'` em `PRO_FEATURES`.
