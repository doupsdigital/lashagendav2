# Análise da campanha — dia 1 (2026-12-21, retrato das 14h)

Primeira leitura da primeira campanha, feita no meio do dia, para a análise da noite
(outra estação/outro chat) partir daqui. Página testada: **só a longa** (`/lash`, v2).
A curta ainda não entrou no teste.

## 1. Números (05h → 14h)

| Etapa | Número | Leitura |
|---|---|---|
| Gasto | R$ 25 | — |
| Cliques | 44 · CPC R$ 0,44 · CTR 1,67% · CPM R$ 7,30 · freq. 1,22 | Topo muito bom |
| Prévias criadas | 16 (Telegram; nomes de profissionais reais) | **36% dos cliques**: excelente |
| `activate_click` | "a maioria" das 16 (conferir o número exato no PostHog) | Gostaram do catálogo |
| `checkout_click` | 2 | **Aqui está o buraco** |
| Compras | 0 | — |

## 2. Leitura

- **O anúncio e a página até a prévia estão funcionando muito bem.** Não mexer no criativo
  nem pausar.
- **A perda está entre "Ativar meu catálogo" e o clique num plano.** O `activate_click` só
  rola a página até a seção de planos (`#oferta`, `SelfServeOffer.tsx`). Ou seja: elas
  clicam, **veem o preço pela primeira vez** e param ali.
- **"0 compras em 16 prévias" ainda não prova nada.** Mesmo que 10% das prévias virassem
  compra, sair 0 em 16 acontece por acaso em cerca de 1 a cada 5 dias. Já o salto de "a
  maioria clicou em Ativar" para "2 foram ao checkout" é um sinal real. Vale agir nele,
  com mudanças baratas e sem risco.

## 3. Hipóteses (da mais provável para a menos)

1. **Expectativa de "grátis" × surpresa do preço.** A página repete "grátis" ("Criar meu
   catálogo grátis", "Grátis · Leva 10 segundos"). O preço só aparece depois do "Ativar".
   A sensação dela pode ser "achei que era de graça", e não "está caro".
2. **Medo de pagar antes de usar com cliente de verdade.** É uma marca nova, não há teste
   com clientes reais e **não há nenhuma garantia na página** (nenhuma menção a garantia ou
   reembolso em `self-serve-v2/`). Pela lei (CDC, art. 49), compra online já tem 7 dias de
   arrependimento. Prometer isso na página não custa nada e tira o risco da cabeça dela.
3. **Momento.** O clique acontece no celular, no horário de trabalho. Ela decide à noite ou
   quer mostrar para alguém. A prévia vale 24h, então parte das 16 ainda pode comprar
   hoje à noite.
4. **O preço em si.** É pouco provável que seja a causa principal: R$ 24,90/mês é barato
   para o que entrega. Baixar o preço é a **última** alavanca, não a primeira. O anual de
   R$ 197 à vista pode assustar, mas o mensal aparece primeiro.
5. **Atrito no checkout da Cakto.** Foram 2 idas ao checkout e 0 compras. A amostra é
   pequena, mas precisa ser conferida.

## 4. O que conferir hoje à noite

- **PostHog, funil:** `preview_created` → `preview_reveal_open` → `activate_click` → `checkout_click`.
  - Número exato de cada etapa.
  - `activate_click` separado por `from` (reveal_modal, generator_card ou sticky_bar).
  - `checkout_click` separado por `plan`.
- **PostHog, gravações de sessão** das 16 (o mais valioso, custo zero). Ver o que fazem na
  seção de planos:
  - quanto tempo ficam;
  - se sobem para o FAQ;
  - se fecham a página;
  - se voltam ao próprio catálogo.
- **Voltaram depois?** `preview_reveal_open` com `from: page` indica que ela voltou à página
  com a prévia guardada.
- **Cakto:**
  - checkouts abandonados dos 2 cliques;
  - testar você mesma o checkout no celular, mensal e anual, até a tela de pagamento, sem
    pagar.
- **Meta:** conferir se os eventos `Lead` chegaram, umas 16. É o que permite o remarketing
  da seção 5C.

## 5. Ações sugeridas (rápidas, sem mexer no anúncio)

- **A. Garantia de 7 dias visível** logo acima dos botões dos planos, mais uma pergunta no
  FAQ. Exemplo: "Garantia de 7 dias: se não gostar, devolvemos 100%, sem perguntas."
  Mudança pequena de texto, sem risco.
- **B. Preço claro antes da prévia.** Embaixo do botão "Criar meu catálogo grátis":
  "Prévia grátis por 24h. Para usar com suas clientes: a partir de R$ 24,90/mês."
  - Deve gerar um pouco menos prévias, mas mais qualificadas, e acaba com a surpresa da
    hipótese 1.
  - Fazer A e B juntas: com o volume atual não dá para testar uma de cada vez, e corrigir
    a rota rápido vale mais do que saber qual das duas funcionou.
- **C. Remarketing pequeno** (≈ R$ 10/dia) para quem disparou `Lead` nos últimos 3 dias.
  - Mensagem: "Seu catálogo ficou lindo. Ative por R$ 24,90/mês, com 30 dias de garantia."
  - A prévia vence em 24h; se venceu, ela cria outra em 10 segundos.
  - Lembrar da regra de saúde e pixel (`DECISOES_DE_PRODUTO.md`).
- **D. Medir o que falta** (código pequeno):
  - `offer_view`: a seção de planos apareceu na tela, e por quanto tempo;
  - abrir o próprio catálogo pela prévia.
  
  Sem isso não dá para separar "viu o preço e saiu" de "nem chegou a ver".
- **E. Opcional, para discutir:** prévia de 48h em vez de 24h. Ajudaria quem decide à noite
  ou no dia seguinte, mas perde um pouco da urgência.

**Não fazer agora:** baixar o preço, trocar o criativo, pausar a campanha.

**Aplicado em 2026-12-21 (tarde), A e B, nas duas páginas (longa e curta):**
- **A garantia virou de 30 dias, decisão da dona e por conta dela** (a lei pede 7). O
  objetivo é ela poder usar com clientes de verdade antes de decidir.
- `PreviewGenerator.tsx` (v2): embaixo do "Criar meu catálogo grátis", a linha "Depois, para
  atender suas clientes: a partir de R$ 24,90/mês, com 30 dias de garantia."
- `SelfServeOffer.tsx` (v2): selo dourado "30 dias" com "Risco zero para você · Garantia de
  30 dias · Use com suas clientes de verdade por 30 dias. Se não gostar, devolvemos 100% do
  seu dinheiro. Sem perguntas, sem burocracia."
  - Fica entre os dois cartões; no computador, embaixo dos dois.
  - Aparece uma vez só: repetida embaixo dos botões ficou demais, e em cima dos planos a
    dona não gostou.
- `SelfServeFaq.tsx` (v2, só na longa): nova pergunta "E se eu não gostar?". O pedido de
  reembolso é feito pelo WhatsApp de ajuda.

Ao comparar os números, considerar o horário em que isso subiu para produção.
- Conferir na Cakto o prazo de garantia dos produtos (30 dias, se a Cakto permitir).
- Pedido depois do prazo da Cakto: a dona devolve na mão.
- Reembolso na Cakto desativa o catálogo sozinho (webhook `refund`).

## 6. Quando reavaliar

Até o fim de amanhã devem ser umas 40 prévias. **Se, com A e B no ar, chegar a 40 prévias
com 0 compras**, a questão passa a ser a oferta: teste com clientes reais antes de pagar,
primeiro mês mais barato ou preço. Se vier 1 compra ou mais, manter e seguir medindo.
