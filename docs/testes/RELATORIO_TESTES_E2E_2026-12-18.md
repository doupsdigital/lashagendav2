# Relatório — bateria completa de testes end-to-end (2026-12-18)

> Para a dona do LashAgenda e para qualquer IA que pegar o projeto depois.
> Feito antes da primeira campanha paga (F15.3), em `desenv` (igual à produção neste dia).

## 1. Resumo

**O produto está pronto para receber clientes da campanha.**

- **500 casos testados, 498 passaram.** As 2 falhas são situações raras, que só aparecem quando
  duas coisas iguais chegam **no mesmo instante**. Nenhuma perde dinheiro, apaga dados ou deixa uma
  profissional ver dados de outra.
- **Nenhum problema crítico, alto ou médio.** São 2 achados baixos e 7 observações. Todos ficaram
  só registrados aqui: o código do app **não** foi mexido durante os testes.
- O que mais importa para a campanha funcionou do começo ao fim:
  - **Compra → acesso:** prévia → pagamento → app liberado → login automático.
  - **Agenda sem horário duplicado:** 30 clientes tentando o mesmo horário ao mesmo tempo → só 1
    conseguiu, e o banco inteiro terminou sem nenhum horário sobreposto.
  - **Isolamento:** em nenhum teste um estúdio viu ou mexeu nos dados de outro.
  - **Pro:** fica bloqueado no servidor para quem não pagou e liberado para quem pagou.
  - **Relatórios:** batem centavo por centavo com a conta feita direto no banco.

## 2. Como foi testado

- **Sem navegador.** Os testes chamam as mesmas rotas que as telas chamam, do jeito que o celular
  da cliente ou da profissional faria, e conferem a resposta e o banco de dados.
- **Ambiente:**
  - a mesma versão que roda na Vercel, montada no computador (`next build`), ligada ao banco de
    **desenvolvimento**;
  - Telegram, e-mail e notificações desligados nesse servidor de teste, para nenhuma mensagem
    chegar de verdade;
  - pagamentos da Cakto **simulados** (os mesmos avisos que a Cakto manda).
- **Pessoas simuladas:**
  - cada "pessoa" (cliente, profissional, admin) usou um endereço de internet (IP) diferente;
  - os limites de tentativas foram testados também com o mesmo IP repetido.
- **Trava de segurança:** os scripts se recusam a rodar se o banco for o de produção ou se o
  servidor não for o do próprio computador.
- **Tempo:** a rodada completa leva cerca de 3 minutos.
- **Scripts:** guardados em `scripts/e2e/` para repetir quando quiser (`npm run test:e2e`; ver
  `scripts/e2e/README.md`).

## 3. Resultado por área

| # | Área | Casos | Passaram | Falharam |
|---|---|---|---|---|
| 01 | Prévia e compra (Cakto: compra, renovação, cancelamento, recusa, reembolso, chargeback, avisos repetidos) e admin | 49 | 47 | 2 |
| 02 | Acesso e login (link mágico, link curto, senha, esqueci a senha, sair, admin) | 33 | 33 | 0 |
| 03 | Configuração (Meu negócio, horários, bloqueios, regras, pausar, trocar link, editor do catálogo, primeiros passos) | 59 | 59 | 0 |
| 04 | Agendamento pela cliente (horários livres, agendar, cancelar, .ics) | 48 | 48 | 0 |
| 05 | Agenda da profissional (manual, aprovar, concluir, falta, desfazer, remarcar, registro antigo) | 50 | 50 | 0 |
| 06 | Concorrência e volume (corridas, estúdio com 412 agendamentos e 150 clientes) | 28 | 28 | 0 |
| 07 | Clientes (cadastro, busca, editar, duplicado, excluir) | 26 | 26 | 0 |
| 08 | Pro (bloqueio sem Pro, compra/cancelamento/reembolso do Pro, ficha, relatórios, sinal, fidelidade) | 55 | 55 | 0 |
| 09 | Segurança e isolamento (dados de outro estúdio, "saúde fora do app", pixel, cookies) | 44 | 44 | 0 |
| 10 | Acesso vencido e rotinas diárias | 29 | 29 | 0 |
| 11 | Todas as páginas, com e sem login, e envio de fotos | 79 | 79 | 0 |
| | **Total** | **500** | **498** | **2** |

Além disso, `npx tsc --noEmit`, `node scripts/check-integrity.js`, os 557 testes de `npm test` e o
`next build` passaram.

## 4. Achados

Gravidade: **crítico** (perde dinheiro, dados ou mistura estúdios) · **alto** (trava uma função
importante) · **médio** (incomoda bastante gente) · **baixo** (raro ou só visual) · **observação**
(não é erro, mas vale saber).

### Crítico, alto e médio: nenhum

### A1 — Baixo: duas prévias com o mesmo nome no mesmo segundo dão "erro"

- **O que acontece:** duas pessoas criam a prévia com exatamente o mesmo nome no mesmo instante.
  Uma recebe a prévia. A outra recebe "erro, tente de novo" (erro 500) em vez da mensagem certa,
  "já existe um catálogo com esse nome, coloque o sobrenome".
- **Impacto:** quase nulo. Precisa de duas pessoas com o mesmo nome clicando no mesmo segundo, e ao
  tentar de novo ela já recebe a mensagem certa. Nenhum dado é perdido.
- **Como reproduzir:** 3 pedidos iguais em paralelo para `POST /api/preview/create`. Resultado:
  1 ou 2 respondem 200 e 1 responde 500. Suíte `01-aquisicao`.
- **Causa:** em `src/lib/self-serve-catalog.ts`, o app confere se o endereço está livre e só
  depois grava. Quando os dois pedidos chegam juntos, o banco recusa o segundo (código `23505` no
  `slug`), e essa recusa vira `db_error`.
- **Correção sugerida (pequena):** tratar o `23505` do `slug` como `slug_taken` (resposta 409 com
  a mensagem certa), ou calcular o endereço de novo e tentar mais uma vez.

### A2 — Baixo: o mesmo aviso da Cakto chegando 3 vezes ao mesmo tempo é processado 3 vezes

- **O que acontece:** se a Cakto mandar o mesmo aviso de compra 3 vezes no mesmo instante, os 3
  passam pela conferência de "repetido" antes de qualquer um ser gravado.
- **Impacto:**
  - as **datas ficam certas** (o teste confirmou: soma só 1 mês, não 3);
  - mas o **e-mail de acesso** e a **mensagem de venda no Telegram** podem sair em dobro ou em triplo;
  - avisos repetidos que chegam um depois do outro (o caso comum) já são ignorados corretamente.
- **Como reproduzir:** 3 `purchase_approved` idênticos em paralelo para
  `/api/billing/cakto-webhook`. Os 3 ficam com `result = processed` em `cakto_events`. Suíte
  `01-aquisicao`.
- **Causa:** a proteção contra repetido (`dedupe_key`) confere e grava em dois passos separados.
- **Correção sugerida:** índice único em `cakto_events.dedupe_key` para os processados, e "reservar"
  o aviso gravando a linha **antes** de processar. Quem não conseguir gravar é o repetido.

### Observações

| # | O que é | Por que importa | Sugestão |
|---|---|---|---|
| O1 | Na corrida por um horário, quem **perdeu** também vira cliente cadastrada, sem agendamento (no teste de 30 pessoas, 28 cadastros ficaram na lista). | Só acontece em disputa real pelo mesmo horário. Fica um nome a mais na lista de clientes, sem prejuízo. | Criar a cliente só depois de garantir o horário, ou apagar a cliente nova quando o horário falhar. |
| O2 | Endereço de catálogo que não existe (ou o antigo, depois de trocar o link) mostra "Catálogo Não Encontrado", mas responde como página normal (HTTP 200) e sem aviso para o Google não guardar. | O Google pode guardar endereços errados ou velhos. Para a cliente final não muda nada. | Responder 404 (`notFound()`) ou colocar `noindex` nessa tela. |
| O3 | O envio de foto do catálogo aceita um arquivo que **não é imagem** se ele vier marcado como imagem: a otimização falha e o original é guardado. Também não há limite de envios. | Só quem já pagou (tem o token de edição) consegue. O arquivo é servido como imagem e não roda como página. Risco: uso indevido de espaço. | Recusar quando a otimização falhar (menos GIF) e pôr um limite de envios por hora. |
| O4 | Pedido de agendamento com dados "quebrados" (fora do formato) responde "erro interno" (500) em vez de "dados inválidos" (400). | Só acontece com alguém mexendo na API por fora. A tela nunca manda isso. | Responder 400 quando o `request.json()` falhar. |
| O5 | Duas rotas apagam campos que não vieram no pedido: editar cliente **sem** o campo WhatsApp apaga o WhatsApp, e salvar o catálogo com dados parciais limpa os campos ausentes. | As telas sempre mandam tudo, então hoje não acontece. É uma armadilha para quem mexer no código depois. | Documentar ou passar a só atualizar o que veio. |
| O6 | Os limites de tentativas (agendar, criar prévia, login etc.) usam o IP do cabeçalho `x-forwarded-for`. | Na Vercel esse cabeçalho é preenchido pela própria Vercel (segundo a documentação dela), então o limite vale. Não dá para provar no teste local. | Conferir uma vez em produção (ex.: 11 tentativas de login seguidas → a 11ª bloqueada). |
| O7 | A imagem de compartilhamento do catálogo (a que aparece quando o link é colado no WhatsApp) é a resposta mais lenta: 1,5 a 2,3 s. | Só é gerada quando alguém cola o link. Não atrapalha a cliente. | Nada por agora. |

## 5. O que funcionou bem (destaques)

- **Agenda à prova de corrida:**
  - 30 clientes no mesmo horário → 1 agendamento;
  - 4 horários encavalados ao mesmo tempo → nenhuma sobreposição;
  - profissional encaixando e cliente agendando o mesmo horário juntas → só 1 entra;
  - aprovar o mesmo pedido 5 vezes ao mesmo tempo → 1;
  - remarcar dois agendamentos para o mesmo horário → 1;
  - "prêmio usado" clicado 3 vezes → 1 prêmio só.
  - A trava fica no próprio banco, então vale mesmo se a tela falhar.
- **Horários livres certos:** foram conferidos contra uma conta feita à parte, sem usar o código do
  app. Bateram:
  - almoço;
  - sábado só de manhã;
  - domingo fechado;
  - dois serviços juntos;
  - antecedência mínima;
  - janela de dias;
  - bloqueios de dia inteiro e de faixa;
  - horários já ocupados.
- **Mesma cliente, um cadastro só:** o mesmo celular escrito de 5 jeitos diferentes (com +55, com
  0, sem o 9, com traço) virou um cadastro só, inclusive com pedidos ao mesmo tempo.
- **Isolamento entre estúdios:** com a sessão de um estúdio, nenhuma tentativa leu, mudou ou apagou
  nada de outro. Foram testados agendamentos, clientes, ficha, registros, bloqueios, horários,
  regras, link, catálogo e fidelidade.
- **Campos extras ignorados:** mandar "me dá o Pro" (`manual_pro`, `pro_until`, `paid_until`) junto
  com um formulário não teve efeito.
- **Textos com código escondido aparecem como texto:** um `<script>` gravado no nome, endereço,
  mensagem ou observação aparece como texto, sem rodar, no catálogo, no link da cliente e no app.
- **Pagamentos:**
  - compra, renovação (+1 mês), anual (+12 meses), cancelamento (continua até o fim do período),
    recusa, reembolso e chargeback (cortam na hora);
  - aviso atrasado depois de reembolso é ignorado;
  - aviso repetido é ignorado;
  - compra de quem já tinha a prévia vencida (mas ainda não apagada) ativa a mesma prévia.
- **Pro:**
  - sem o Pro, a ficha, o sinal, a fidelidade e os relatórios ficam **bloqueados no servidor**, não
    só escondidos na tela;
  - retirar a autorização da ficha continua liberado (direito da cliente);
  - Pro cancelado vale até o fim do mês pago; Pro reembolsado é cortado na hora e o básico continua;
  - Pro vencido tem a mesma folga de 3 dias do básico, e o que já estava salvo na ficha não some;
  - cancelar o Mensal de quem já assinou o Pro (o upgrade) **não** marca a assinatura como cancelada.
- **Relatórios:** a soma de 60 dias com 148 agendamentos bateu exatamente com a conta no banco
  (R$ 14.450, 112 concluídos, 22 cancelados, 14 faltas).
- **Sinal:**
  - o agendamento online fica esperando o sinal, com a chave Pix e o link do comprovante no WhatsApp;
  - ao confirmar, o sinal fica marcado como recebido;
  - o agendamento manual da profissional não pede sinal;
  - sem o Pro, o sinal não é cobrado nem se estiver ligado no banco.
- **Fidelidade:**
  - conta só atendimentos concluídos, dos serviços marcados e depois de ligar o cartão;
  - serviço de outro estúdio é descartado;
  - cartão incompleto não deixa dar o prêmio.
- **Acesso vencido:**
  - folga de 3 dias funcionando;
  - depois dela, o catálogo para de agendar e o app não salva nada (7 tipos de gravação
    conferidos), mas continua abrindo para ela ver o aviso e renovar;
  - liberação manual do admin e renovação religam na hora.
- **Rotinas diárias:**
  - só rodam com a senha;
  - apagam só prévias vencidas, mantêm as válidas, suspendem só quem passou da folga e não
    encostam em quem está em dia.
- **Regra "nada de saúde fora do app":**
  - nenhuma página pública tem os termos proibidos (`/`, `/lash`, `/lashc`, `/lash-nova`, vitrine,
    ativação, entrar e catálogo);
  - o pixel da Meta só é montado nas páginas de venda (`/`, `/lash`, `/lashc`), nunca em `/app` ou
    `/c`;
  - os eventos do pixel não têm esses termos.
- **Cookies e telas protegidas:**
  - cookies de sessão protegidos (HttpOnly, SameSite=Lax, Secure);
  - o app, o admin e o login não abrem dentro de outro site;
  - o login não aceita redirecionar para fora.
- **Páginas:** nenhuma das 79 visitas deu erro 500. Isso incluiu:
  - todas as telas do app com e sem Pro, e sem login (sem mostrar dados);
  - o admin;
  - datas absurdas na URL.

## 6. Desempenho

Medido no computador, com o banco de desenvolvimento na nuvem. Na Vercel os números devem ser
parecidos ou melhores.

| O quê | Tempo |
|---|---|
| Criar a prévia | ~0,4 s |
| Horários livres de um dia | ~0,3–0,4 s |
| Agendar, com 30 pessoas ao mesmo tempo | ~0,9 s cada |
| **Estúdio cheio** (412 agendamentos, 150 clientes): Início | 0,17 s |
| Agenda (dia / mês) | 0,15 s / 0,23 s |
| Clientes / perfil da cliente | 0,13 s / 0,19 s |
| Relatórios (padrão / 120 dias) | 0,16 s / 0,23 s |
| Catálogo público | 0,14 s |
| Cadastrar 150 clientes | 4 s (15 por vez) |
| Lançar 292 agendamentos antigos + fechar os 292 | 22 s |

Nenhuma tela ficou lenta com o volume de um estúdio movimentado.

## 7. O que NÃO foi testado

- **A tela no navegador:** cliques, layout, celular de verdade e o PWA instalado. O teste olha as
  respostas e o banco, não a aparência.
- **Cakto, e-mail (Resend), Telegram e notificações de verdade.** Os avisos da Cakto foram
  simulados, e e-mail, Telegram e push foram desligados de propósito. Esses já tinham sido testados
  com compras reais antes (ver `docs/atual/ESTADO_ATUAL.md`).
- **Login com Google** (depende do Google). Login por e-mail e senha foi testado.
- **Comportamentos que só existem na Vercel:** o cabeçalho de IP (O6), o HSTS e as rotinas diárias
  agendadas (aqui elas foram chamadas na mão).
- **O pixel disparando de verdade** (não há ID do pixel no computador). Foi conferido no código
  onde ele é montado e quais eventos manda.
- **Fotos de verdade no catálogo:** só uma imagem mínima de teste, apagada no fim.

## 8. Dados que ficaram para olhar

- **Restou no banco de dev:**
  - o `teste-lash`, igual a antes (17 agendamentos, 10 clientes, 7 serviços);
  - um **estúdio cheio**: "Studio Cheio (teste)", endereço `/c/e2ejabfbj`, com Pro, sinal (R$ 30)
    e fidelidade (meta 3) ligados, 419 agendamentos (120 dias para trás e 30 para frente, com
    concluídos, faltas, cancelados e aguardando) e 151 clientes.
- **Para abrir já logado** (com o servidor de desenvolvimento rodando na porta 3001):
  `node scripts/e2e/abrir-estudio-cheio.mjs`. O link de login vai direto para o navegador, sem
  aparecer na tela.
- **Para apagar também o estúdio cheio:** `node scripts/e2e/cleanup.mjs --apply --all`.
- **O que foi apagado:** todo o resto criado pelos testes (estúdios, agendamentos, logins, avisos da
  Cakto de teste, registros de prévia e limites de tentativas). Depois disso, a conferência no banco
  inteiro achou **zero horários sobrepostos**.
- **Produção** não foi tocada em nenhum momento.

## 9. Recomendação para a campanha

1. **Pode subir a campanha.** Nenhum achado impede vender, ativar ou atender.
2. **No primeiro dia, acompanhe:**
   - a tela **Admin → Cakto**: toda compra deve aparecer como `processed`;
   - o Telegram: se uma mesma venda chegar duas vezes, é o caso A2, sem prejuízo nas datas.
3. **Na próxima rodada de código** (não precisa ser antes da campanha):
   - corrigir A1 e A2, que são pequenos;
   - avaliar O1, O2 e O3.
4. **Depois de qualquer mudança grande, rode a bateria de novo** (`npm run test:e2e`, cerca de 3 min)
   e compare com este relatório.
