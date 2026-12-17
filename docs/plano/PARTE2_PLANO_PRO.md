# Parte 2 — Plano Pro e vitrine de produtos

> Conversa com a dona em **2026-12-17**. Só ideias e decisões: **nada disto foi implementado**.
> Nada daqui entra antes de a F15 terminar (anúncio rodando) e de a dona pedir.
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
| **A. Lembrete de manutenção** | 🔒 | ✅ |
| **B. Clientes sumidas** | 🔒 | ✅ |
| **D. Sinal contra falta** (opcional, ela liga se quiser) | 🔒 | ✅ |
| **H. Cartão fidelidade** | 🔒 | ✅ |
| Vitrine "Para você" (seção 6) | ✅ | ✅ |

**Primeiro Pro (ordem sugerida de implementação):** ficha + relatórios (só bloquear o que já
existe) → A + B (feitos juntos) → D → H.

**Preço do Pro:** em aberto. Referência inicial: **R$ 39,90 a R$ 49,90/mês**; decidir depois de
ver como o básico vende. Se terá versão anual, também em aberto.

---

## 4. Os recursos do Pro

**"Sem WhatsApp"** nesta conversa significa **sem integração/API de WhatsApp** (mensagem automática,
custo por mensagem). Botão que abre o WhatsApp da cliente com mensagem pronta é **bem-vindo**.

### A. Lembrete de manutenção — complexidade baixa a média
- No Início, a lista **"Para chamar hoje"**: "Maria · 18 dias desde a última manutenção".
- Botão que abre o **WhatsApp da cliente com a mensagem pronta** (ex.: "Oi, Maria! Já faz 18 dias
  da sua manutenção, vamos marcar?" + link do catálogo). Facilitar ao máximo.
- Cada serviço ganha o campo **"retorno a cada X dias"** (ex.: manutenção a cada 20 dias).
- Calculado a partir do último atendimento concluído da cliente (o histórico já existe).
- Marcar "já chamei" para sair da lista.

### B. Clientes sumidas — complexidade baixa (feita junto com a A)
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
- A decidir na implementação: prazo para o sinal e o que acontece se não chegar (liberar o horário
  sozinho ou só avisar a profissional).

### H. Cartão fidelidade — complexidade média — precisa ser MUITO fácil
- Uma configuração só: "A cada **[10]** atendimentos, a cliente ganha **[texto livre]**".
- O app **conta sozinho** os atendimentos concluídos — nada a marcar a mais.
- No perfil da cliente: cartão de selos (●●●●●●○○○○, "faltam 4").
- Quando completa: aviso "🎁 Ganhou o prêmio" no agendamento dela na Agenda e botão
  "Prêmio usado", que zera o cartão.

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

---

## 7. Talvez no futuro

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
