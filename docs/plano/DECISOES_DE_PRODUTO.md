# Decisões de produto — LashAgenda v2

> Registro das decisões tomadas na conversa de 2026-11-19, que deu origem ao v2. Quando uma
> decisão mudar, **edite aqui** e anote a data. O plano (`PLANO_LASHAGENDA_V2.md`) implementa
> o que está aqui.

---

## 1. Contexto: por que existe um v2

- **LashAgenda v1 (julho/2026):** app de agendamento só para lash designers. Produto bom, mas
  difícil de vender — a lead já tem um sistema (generalista) e não quer trocar. Exigia
  marketing pesado e X1.
- **StudioMenu (set–nov/2026):** catálogo digital interativo que substitui o PDF de preços.
  O produto que mais vendeu e mais recebe elogio. Ensinou muito: o que atrai a lead é a
  **vitrine bonita**; vender sem X1 (prévia pelo nome + Cakto) é o caminho.
- **O que os dados mostraram:** as assinantes do StudioMenu usam o botão de **WhatsApp**, não o
  agendamento automático. Mas **leads perguntam** por agendamento automático — umas 4 foram
  perdidas por isso. Conclusão: o agendamento automático é uma funcionalidade de **decisão de
  compra** (mata objeção), mais do que de uso diário. O produto precisa vendê-lo, e também
  oferecer o meio-termo da **aprovação manual**.

**O v2 é:** o LashAgenda (gestão + agendamento) com a experiência do StudioMenu (catálogo,
editor, telas de agendamento, app, venda automática), construído a partir do código do
StudioMenu e com o modelo de dados do LashAgenda.

---

## 2. Relação entre os produtos

- **StudioMenu continua em produção como está** (tem clientes pagantes). Nada do v2 mexe nele.
- O **agendamento automático deixa de ser vendido no StudioMenu** — passa a ser exclusivo do
  LashAgenda. O botão de agendar pelo WhatsApp do StudioMenu **fica** (é o que as clientes usam).
- **Estratégia futura (decidir depois do v2 pronto):** o StudioMenu vira a "vitrine" mais
  barata e de entrada; o LashAgenda é a evolução ("já pensou suas clientes vendo esse catálogo
  incrível e agendando sozinhas?"). Consequência técnica **já agora**: o catálogo do v2 mantém o
  formato do StudioMenu (serviços, categorias, temas, modelos), para uma importação futura
  StudioMenu → LashAgenda ser quase direta (ver `BACKLOG_FUTURO.md`).
- O LashAgenda também precisa funcionar **sozinho**, com anúncio e página próprios — não só
  como upgrade do StudioMenu.
- **Decisão de 2026-12-10 (F15.4):** por enquanto o StudioMenu **não** será porta de entrada
  para o LashAgenda. A dona vai anunciar o LashAgenda sozinho. A ideia da vitrine fica para
  depois, se fizer sentido com dados.

---

## 3. Base técnica

- **Repositório novo** `doupsdigital/lashagendav2`, nascido de uma **cópia** do StudioMenu
  (snapshot da branch `desenv`, commit `092022e`, 2026-11-19). Não é fork com histórico: o
  histórico começa do zero aqui.
- **Banco novo e separado** (Supabase próprio). O modelo de dados **não** é o `orders` do
  StudioMenu: é o do LashAgenda v1 (estúdio, clientes, serviços, variações, agendamentos),
  redesenhado (ver arquitetura no plano).
- **Mesma forma de trabalho do StudioMenu:** `desenv`/`main`, docs `atual/`, playbook, banco
  dev separado, testes pela usuária antes de cada commit.
- **v1 fica em `legacy/lashagenda-v1/`** como especificação, só leitura.

---

## 4. Preço e venda

| Item | Decisão |
|---|---|
| Planos no lançamento | **Um plano só**, com tudo dentro. A progressão de valor no lançamento é StudioMenu → LashAgenda. Uma divisão Básico/Pro pode vir depois, com dados de uso; a estrutura para restringir por plano fica pronta, mas desligada. **Atualizado em 2026-12-17 (parte 2):** dois planos — Básico (Mensal/Anual) e Pro (linha abaixo). |
| Plano Pro (2026-12-17) | **R$ 39,90/mês**, só mensal (Cakto, assinatura, cartão ou Pix). Inclui tudo do básico + **ficha da cliente** e **relatórios** + **sinal contra falta** (2026-12-18: valor fixo em R$ por Pix, a profissional confirma; só agendamentos feitos pela cliente) + **cartão fidelidade** (2026-12-18: a cada N atendimentos concluídos com os serviços que ela marca, a cliente ganha um prêmio; conta a partir do dia em que liga; a cliente vê o cartão) (lembrete de manutenção e clientes sumidas ficaram para "talvez no futuro" em 2026-12-18). Vendido **só dentro do app** por enquanto (a ficha não pode ir para fora — seção 5). Upgrade de quem paga o Mensal: assina o Pro e a dona cancela o Mensal na Cakto. Detalhes em `docs/plano/PARTE2_PLANO_PRO.md`. |
| Mensal | **R$ 24,90/mês** desde 2026-12-15 (antes R$ 22,90; o número das telas fica em `src/lib/pricing.ts`) (Cakto, assinatura, **cartão ou Pix** — mudado em 2026-12-04, U1 de `docs/atual/MELHORIAS-UI.md`: antes era só cartão; quem não tem cartão ficava de fora. Com Pix comum a cliente paga a cobrança todo mês; com Pix Automático, quando a Cakto o devolver, o débito é automático) |
| Anual | **R$ 197/ano** (Cakto, **Pix, pagamento único**, acesso de 1 ano — decidido em 2026-11-26, F11.2) |
| Ordem dos planos na landing (2026-12-15) | **Mensal primeiro, Anual logo abaixo** (no computador: Mensal à esquerda, Anual à direita) — decisão da dona. O Anual continua com o selo "MAIS VANTAJOSO" e o "Economize R$ X no ano". Na animação dos planos, o Mensal fica por cima e o Anual sai de trás dele. |
| Gateway | **Cakto** (substitui o Asaas; não há clientes antigos a migrar) |
| Venda | Autosserviço, **sem X1**: anúncio → página → prévia pelo nome → Cakto → ativação automática → e-mail de acesso (Resend). Prévia pede **só o nome** (sem e-mail/telefone, para não travar a geração) e prévia não paga **não é recuperada no X1** — reconfirmado em 2026-12-21, no dia 1 da campanha |
| Prévia | **24h**, só pelo nome (substituiu o trial do v1); desde 2026-12-22 ela edita os serviços e preços na prévia |
| Teste grátis (2026-12-23) | **7 dias, sem cartão, junto com "Assinar agora"** no cartão de pagamento (depois da prévia; não aparece no anúncio nem no topo). Dá só o **básico**; o Pro continua bloqueado. Pede **e-mail e WhatsApp** (um teste por número). Quem assina durante os 7 dias garante o preço de lançamento e os dias que sobram somam. Acaba na data, sem folga: catálogo fora do ar, app só para consulta, tudo guardado por 30 dias (aviso por e-mail 7 dias antes de apagar). **Sem order bump** no checkout: outros produtos só dentro do app. Liga/desliga em `src/lib/teste-gratis.ts` |
| Landing (F15.1, 2026-12-15) | **Duas versões para teste A/B pelos anúncios** (a página não sorteia nada): **longa** em `/` e `/lash`, que conta a história inteira e deixa o gerador da prévia **no fim, como clímax**, logo antes dos planos (diferente do plano original, que punha a prévia no topo — decisão da dona: primeiro ela vê o produto, depois testa com o nome dela); **curta** em `/lashc` (topo → gerador → planos), fora dos buscadores. Comparação no PostHog pelo campo `variant` (`longa`/`curta`). |

---

## 5. Regra de saúde e pixel (crítica)

O pixel da Meta usado no LashAgenda v1 foi **restringido por falar de questões de saúde** —
provavelmente por causa da ficha de anamnese. Regras do v2:

1. A ficha da cliente (anamnese + ficha técnica) **existe e é mantida**, mas é divulgada e
   acessada **só dentro do app**.
2. **Nunca** em anúncio, landing page, página de checkout, e-mail de marketing, vídeo de venda
   ou qualquer página com pixel: as palavras anamnese, saúde, alergia, gestante, gravidez,
   medicamento, doença, tratamento médico, clínica/clínico, prontuário.
3. **O pixel só roda na landing page e no checkout da Cakto.** Nunca no app da profissional
   (`/app/...`), nunca no catálogo público das profissionais (subdomínios), nunca na página do
   agendamento da cliente.
4. URLs e eventos de pixel não carregam parâmetros com esses termos. Vale para os **nomes de campanha, conjunto e
   anúncio**: eles vão no link do checkout, inclusive o do app e dos e-mails do teste (2026-12-23).
5. Dentro do app, o nome da funcionalidade é **"Ficha da cliente"** (abas "Ficha técnica" e
   "Saúde e cuidados"), não "anamnese" em destaque.
6. **Pixel novo** para o v2 (nunca reaproveitar o pixel restrito do v1).
7. LGPD: dado de saúde é **dado pessoal sensível**. A ficha só é lida e gravada no servidor,
   só pela profissional dona do estúdio, e a ficha tem um registro de consentimento da cliente.

---

## 6. Funcionalidades — o que fica, o que sai (decidido item a item)

Legenda: ✅ fica · 🔁 fica, refeito no modelo do StudioMenu · ⭐ fica (candidato a plano
superior no futuro; no lançamento está no plano único) · ❌ sai.

### App da profissional

| # | Funcionalidade (v1) | Decisão | Fase |
|---|---|---|---|
| 1 | Cadastro (e-mail, senha, negócio, slug) | 🔁 Compra Cakto + prévia pelo nome + login automático | F11 |
| 2 | Login (e-mail/senha, Google, recuperar senha) | 🔁 "Criar acesso" do StudioMenu (Google ou senha, depois da compra) | F11 |
| 3 | Trial de 7 dias | 🔁 Prévia de 24h (F11) e, desde 2026-12-23, teste grátis de 7 dias que começa da prévia | F11/F15 |
| 4 | Painel "Meu Estúdio" (hoje, aguardando, faturado, receita 7 dias, novas clientes, ações rápidas) | ✅ Mais enxuto, no estilo do Início do StudioMenu | F9 |
| 5 | Agenda (dia/mês — **sem semana**, decidido em 2026-11-25 na F6.2, manual, confirmar/recusar, concluir com valor recebido, falta, trancar horário) | ✅ Coração do produto · 🔁 visual do StudioMenu | F6 |
| 6 | Meus horários + bloqueios | 🔁 Editor do StudioMenu + **pausa de almoço / mais de um intervalo por dia** (nenhum dos dois tem hoje) | F4 |
| 7 | Serviços (foto, descrição, duração, valor, ativo, prévia) | 🔁 Editor visual do StudioMenu, com categorias | F3 |
| 8 | Variações de serviço | ✅ **Usar** (ex.: manutenção fio a fio / volume russo) | F3 |
| 9 | Lista de clientes (busca, WhatsApp, cadastro automático ao agendar) | ✅ | F7 |
| 10 | Perfil da cliente (dados, histórico, faltas, atendimento manual) | ✅ | F7 |
| 11 | Ficha de anamnese + ficha técnica (curvatura, espessura, mapping, técnica, retenção) | ⭐ Mantida, **só dentro do app** (regra da seção 5). **No plano Pro desde 2026-12-17** | F8 |
| 12 | Relatórios por período | ⭐ **No plano Pro desde 2026-12-17** (o básico fica com "Faturado hoje/no mês" do Início) | F9 |
| 13 | Link de agendamento | 🔁 Vira `fernanda.lashagenda.com` + QR code | F10/F13 |
| 14 | Dados do negócio (nome, descrição, Instagram, endereço, logo) | ✅ | F10 |
| 15 | Identidade visual (paletas, cores, modo escuro) | 🔁 Temas e modelos do StudioMenu (Rosé/Luxury, Mosaico/Clássico) | F3 |
| 16 | Regras de agendamento (aprovação automática, antecedência de cancelamento, mensagem pós-agendamento) | ✅ | F5/F10 |
| 17 | Assinatura (Asaas) | 🔁 Cakto | F11 |
| 18 | Tour guiado | 🔁 "Primeiros passos" do StudioMenu | F11 |
| 19 | Notificação push | ✅ Versão do StudioMenu | F5/F12 |
| 20 | Instalar app (PWA) | ✅ | F12 |
| 21 | Botão de ajuda (WhatsApp) | ✅ | F10 |
| 22 | Tutoriais | ❌ (vídeos nos Primeiros passos) | — |
| 23 | Log de auditoria | ❌ | — |
| 24 | 7 landing pages antigas | ❌ Uma página nova no modelo de autosserviço do StudioMenu | F15 |

### Lado da cliente final

| # | Funcionalidade (v1) | Decisão | Fase |
|---|---|---|---|
| 25 | Catálogo (serviços + perguntas frequentes) | 🔁 O catálogo do StudioMenu | F3 |
| 26 | Agendar (4 etapas, como convidada; dedupe por WhatsApp) | 🔁 Telas do StudioMenu + lógica de clientes do v1 | F5 |
| 27 | Meus agendamentos (com conta) | 🔁 **Link único do agendamento** (ver, cancelar respeitando a antecedência), sem conta | F5 |
| 28 | Perfil da cliente (ela edita os próprios dados) | ❌ | — |
| 29 | App da cliente instalável com token | ❌ | — |

### Modos de agendamento (decorrência das seções 1 e 2)

A profissional escolhe como o botão "Agendar" do catálogo funciona:

- **Automático** — a cliente escolhe o horário e já fica confirmado.
- **Com aprovação** — a cliente escolhe o horário, fica "aguardando"; a profissional confirma
  ou recusa com um toque (o meio-termo para quem gosta de controlar pelo WhatsApp).
- **Botão de WhatsApp** — opcional, liga/desliga, pode conviver com os dois modos acima.
- **Pausar agenda** — como no StudioMenu: some o agendamento do catálogo sem perder o app.

O carro-chefe vendido é o agendamento (automático ou com aprovação).

---

## 7. Domínio e marca

- Domínio: **`lashagenda.com`** (já é da usuária, está ativo).
- Link da profissional: **`<slug>.lashagenda.com`** (como `fernanda.studiomenu.art`).
- Nome do produto: **LashAgenda**. "v2" é só o nome do repositório.
- **Paleta do app da profissional (2026-12-10, U4): a do StudioMenu**, idêntica à de
  `Downloads/studiomenu/tailwind.config.js`:
  - fundo cinza claro `#F3F5F8` e bordas `#E7E9EE`;
  - cards brancos;
  - rosa `#B04E6C` nos botões (escala `rose` do StudioMenu);
  - texto `#2C1810`;
  - barra do app instalado `#A93259`.

  Substitui a paleta do LashAgenda v1 (bege `#F7F3EE`, vinho `#A85560`), escolhida em
  2026-11-24. Nesta troca não mudaram: os temas do catálogo público (Rosé/Luxury), a página
  de vendas e os e-mails. O ícone e a splash continuam os do v1.
- **Referência visual do app:** `docs/referencias/prototipo-inicio-app.html` (aprovado pela
  usuária em 2026-11-24, incluindo os ícones). As telas do app, em especial o Início (F9.1),
  devem seguir o arranjo desse protótipo. As cores agora são as do StudioMenu (U4).
- **Agenda sem visão semana (2026-11-25, F6.2):** no celular 7 colunas ficam apertadas; Dia
  (com as setas) + Mês (com marcações) bastam.

---

## 8. Ideias para depois do produto pronto

Ver `BACKLOG_FUTURO.md`. Nenhuma delas entra antes do lançamento.
