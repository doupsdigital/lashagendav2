# Estado atual — LashAgenda v2

> **Fonte de verdade sobre o presente.** Atualizado ao fim de cada fase (e sempre que algo
> importante mudar).
>
> Última atualização: **2026-12-31 — e-mail recusado uma vez não recebe mais nada e avisos de e-mail no Telegram sem som (PR #79); trial-01-pdf mantido (R$ 5,20/teste em 3 dias).** (Antes: **2026-12-30 — termômetro pelo que ela mexe no catálogo e mensagens de acompanhamento no WhatsApp (PR #78); confirmação no "+1 mês" do admin (PR #77).** (Antes: **2026-12-29 — termômetro do teste grátis com resumo diário no Telegram às 20h (PR #76); card "Crie sua senha" no topo do app (PR #75) e motivo do e-mail recusado no aviso do Telegram (PR #74); o botão da prévia (PR #73) levou de ~11% para ~42% das prévias ao teste grátis; ver F15.3 em "Próxima etapa".** (Antes: **2026-12-28 — "Publicar grátis por 7 dias" direto da prévia, preço no cadastro do teste e FAQ sempre visível no ar (PR #73); conjunto StartTrial na campanha ABO a partir de 29/12; ver F15.3 em "Próxima etapa".** (Antes: **2026-12-23 — teste grátis de 7 dias, lembretes por e-mail e limpeza dos testes não assinados no ar; ver item "Teste grátis de 7 dias" nas pendências. "Para você" na barra, com os três produtos, também no ar. Origem do anúncio até a assinatura (Números → "Por anúncio") no ar.** (Antes, no mesmo dia: **entrega do acesso pelo WhatsApp (botão no Telegram) e aviso de e-mail que não chegou, no ar; ver item "Entrega do acesso" nas pendências.** (Antes, no mesmo dia: **primeira venda pelos anúncios (Purchase chegou e foi atribuído); teste ABO dos 4 criativos ativo; ver F15.3 em "Próxima etapa".** (Antes: **2026-12-22 — prévia editável (parte 1: serviços e preços) no ar; ver item "Prévia editável" nas pendências.** (Antes, no mesmo dia: **tema Luxury no ar (medalhão na landing para trocar Rosé ↔ Luxury; app com "Aparência do app" em Configurações); ver item "Teste do tema Luxury" nas pendências.** Antes, no mesmo dia: teste "só o Mensal" no ar desde a manhã de 22/12 (chave `PLANOS_NA_PAGINA`), com ancoragem de preço e emojis nos cartões. Antes: 2026-12-21 — tutoriais animados prontos; garantia de 30 dias e preço visível na página de venda. Antes: 2026-12-20 — F15.3 iniciada: primeira campanha no ar; F15.2 concluída; operação conferida de ponta a ponta.))))))

---

## 1. Onde estamos

| | |
|---|---|
| **Fase atual** | **F15 — Página de venda + marketing** (desde 2026-12-10). **F15.1 (landing) concluída em 2026-12-15** — PR #18 na `main`. F14 encerrada. **Preço do Mensal: R$ 24,90 desde 2026-12-15** (PR #20; checkouts da Cakto conferidos) (era R$ 22,90; Anual R$ 197). Na mesma data, a landing passou a mostrar o **Mensal primeiro e o Anual abaixo**. Melhorias de UI U1–U7 em produção (PRs #14–#17; registro em `docs/atual/MELHORIAS-UI.md`). |
| **Próxima etapa** | **F15.3 — acompanhar a primeira campanha** (só na estação de casa). **Pausa de Natal e retomada (2026-12-23 a 2026-12-28):** a dona pausou as duas campanhas em 23/12 (feriado) e religou em 27/12 com **R$ 15 + R$ 15**: CBO só com o **03-avisos** (Lead) e ABO só com o **01-pdf** (Lead; 02, 04 e 05 pausados). **27–28/12:** R$ 42,52, 83 cliques (CPC ~R$ 0,45), 45 prévias (~R$ 0,94), **5 testes grátis** (03-avisos: tainaramaia, mariarita, lalabeauty; 01-pdf: raulash, lariilash; vencem 03–04/01), 0 venda. Os dois criativos empatam no custo por prévia. **Conjunto StartTrial (desde 2026-12-29 05:00):** `trial-01-pdf` (id 120249562668440218) na campanha ABO, otimizando o evento **StartTrial** do pixel, R$ 15/dia, mesmo criativo/público/UTMs; o `teste-01-pdf` (Lead) parou sozinho em 29/12 05:00 (end_time). Comparar o **custo por teste grátis** com a CBO (Lead) depois de 5–7 dias. **Funil no PostHog (27–28/12, por pessoa):** 106 visitas → 42 prévias → 28 tocaram em "Publicar meu catálogo" → **só 8 abriram o teste** → 5 começaram (0 erro) → 1 checkout. O vazamento era o botão levar à oferta, com "Assinar agora" em destaque (7 saíram na hora). Quem converteu abria a dúvida "Como funciona o teste grátis?". **Correção no ar (PR #73):** o botão da prévia virou **"Publicar grátis por 7 dias"** e abre o cadastro direto (`trial_open` com `from` = `reveal_modal` ou `offer_card`); "Prefiro assinar agora" leva à oferta; o cadastro mostra o preço ("Se gostar, continua por R$ 24,90/mês"); "nada é cobrado sozinho" virou "você só paga se decidir assinar" / "sem cobrança automática". No mesmo PR: FAQ sem animação de entrada (perguntas ficavam invisíveis no navegador do Instagram) e reveal dos blocos 25% antes de entrarem na tela. **Medir:** testes por origem e quantos dos testes viram assinatura no dia 7. **Resultado do PR #73 (28/12 18:32 → 29/12 ~9h30):** 24 prévias → **10 testes** (~42%; antes ~11%); 11 de 13 aberturas do teste vieram do botão da prévia (`reveal_modal`). No Gerenciador o StartTrial aparece como evento personalizado (`offsite_conversion.fb_pixel_custom` na API); o pixel recebe StartTrial normalmente. **E-mail de acesso recusado (2026-12-29):** 3 recusados pelo Gmail (lalabeauty, manuelalash, layane) e 2 atrasados (estudiomayara, tallithateles); SPF/DKIM/DMARC do lashagenda.com conferidos e certos — provável e-mail digitado errado ou caixa cheia. **PR #74:** o aviso no Telegram passa a mostrar o e-mail de destino e o motivo em português. **Volta ao app (PR #75):** quem ativa o teste entra no app na hora, quase sempre no navegador do Instagram, e sem senha só volta pelo link do e-mail; só 3 de 15 testadoras criavam senha (passo 4 dos Primeiros passos). Agora há um card "Crie sua senha para voltar depois" no topo do app enquanto não há login (e-mail já preenchido, sem Google; no navegador do Instagram também "Copiar link do meu app"; "Agora não" esconde por 1 dia). Eventos `access_card_open/created/copy_link/snooze` no PostHog. **Termômetro do teste grátis (PR #76, no ar em 2026-12-29):** tabela `studio_activity` (migração `docs/migrations/20261229_termometro.sql`, rodada em dev e prod) grava por dia `visit` (abriu o app, no layout via `after()`), `catalog`, `cover` e `photo` (no `/api/catalog/save`). `src/lib/trial-thermometer.ts` dá a nota só com o que ela fez depois de começar o teste: agendamento pelo catálogo 5; voltou em outro dia 3 por dia; compartilhou, criou senha ou lançou clientes/agenda 2; capa, foto, serviços, horários 1. 🔥 quente = voltou, teve agendamento ou 6+ pontos; 🙂 morna = mexeu em algo; 🧊 fria = só abriu. Cron `/api/cron/trial-thermometer` às 20h de São Paulo manda o resumo no Telegram (cores, quem termina amanhã, frias sem senha, e das que terminaram nos últimos 3 dias a cor e se assinaram). Visitas de 21–29/12 preenchidas a partir do PostHog (32 dias, 23 estúdios). Simulação de 29/12: 21 em teste, 4 quentes, 10 mornas, 7 frias. **Calibrar:** a partir de 03/01, comparar a cor com quem assinou e ajustar os pesos. **Pesos revistos (PR #78, 2026-12-30)** com a lista que a dona fez abrindo os catálogos um a um: só fica 🙂/🔥 quem mexe no catálogo (serviços, capa, foto) ou usa a agenda; voltar, senha, compartilhar e horários só somam (sozinhos = 🧊). Pesos: agendamento 5; serviços, capa, clientes/agenda 2; foto, horários, compartilhar, senha 1; voltar 1/dia (até 3); 🔥 = agendamento ou mexeu e 5+ pontos. Salvar o catálogo grava `services` só quando adiciona ou muda serviço (apagar não conta). A lista da dona foi gravada em `studio_activity` (8 possíveis assinantes): 4 🔥, 4 🙂, 16 🧊. **Mensagens de acompanhamento (PR #78):** a página de envio no WhatsApp do admin (`/admin/entregar/<slug>`) tem, para testadoras, **Acesso** / **Já mexeu** / **Follow-up (fria)**, com sugestão pelo termômetro (1º dia = Acesso) e o celular do cadastro do teste; o botão WhatsApp do card das testadoras abre essa página. **E-mail bloqueado:** endereço recusado entra na lista de bloqueio do Resend e os e-mails seguintes nem saem (aviso "bloqueado"); desde o PR #78 o aviso explica isso. layane e manuelalash só recebem pelo WhatsApp. **Lista de bloqueio própria (PR #79, 2026-12-31):** tabela `email_blocklist` (migração `docs/migrations/20261231_email_bloqueado.sql`, rodada em dev e prod). O webhook do Resend grava o endereço em recusa/falha/bloqueio e `sendEmail` não manda mais para ele (só a troca de senha tenta mesmo assim); lembretes e aviso de exclusão tratam como feito. O aviso no Telegram sai só na primeira vez, **sem som** (`disable_notification`), com "🚫 Não mandamos mais e-mail para esse endereço"; atraso não avisa mais. No aviso de teste/venda: "e-mail NÃO enviado: esse endereço já foi recusado antes". Lista inicial gravada em prod: lalabeauty, thaliasouza, tallithateles (caixa cheia), layane, manuelalash. **Admin (PR #77):** "+1 mês/+1 ano/+1 mês Pro" pedem confirmação (dois cliques sem querer em 30/12 ativaram foxcilios e raulash; desfeito à mão, voltaram ao teste, registrado em `cakto_events`). **Campanha 29/12:** R$ 35,36, 30 prévias, 9 testes; CBO 03-avisos R$ 2,16/teste (8), trial-01-pdf (StartTrial, 1º dia) R$ 16,04/teste (1). Decisão: rodar até 31/12 à noite; se passar de R$ 6/teste, voltar o 01-pdf para Lead. **30/12:** R$ 25,74, 30 prévias, 5 testes — todos do trial-01-pdf (R$ 2,05/teste); 03-avisos 16 prévias e 0 teste. **31/12 até 16h:** R$ 10,53, 8 prévias, 2 testes (03-avisos). **3 dias (29–31/12):** trial-01-pdf R$ 31,17 / 6 testes = **R$ 5,20/teste**; lash-aberto ~R$ 38,40 / 10 = ~R$ 3,84. Abaixo de R$ 6: **mantido**; reavaliar em 02/01 (se ficar acima de ~R$ 4,50/teste, voltar o 01-pdf para Lead). Campanhas seguem ligadas no Réveillon (a Meta segura o gasto sozinha). Algumas prévias de trancistas/cabeleireiras (público vazando um pouco). **Ideias na fila:** explicar o teste em 3 passos perto do botão; remarketing barato (~R$ 5/dia) para quem gerou prévia e não começou o teste. **Análise pelo PostHog:** chave pessoal só de leitura (Query, Insight, Session recording, Person, Event filter) em `.env.local` (`POSTHOG_PERSONAL_API_KEY`, `POSTHOG_PROJECT_ID`, `POSTHOG_HOST`) — nunca versionada; consultas HogQL em `POST /api/projects/<id>/query/`. **PRIMEIRA VENDA (2026-12-22 23:57):** `luizahelena`, Mensal no Pix, R$ 25,89 (líquido R$ 22,41), vinda do anúncio **03-avisos** (prévia criada 23:47 → paga 23:57). Webhook ativou e mandou o e-mail de acesso (Resend aceitou). **Purchase conferido:** chegou ao pixel pelo **servidor da Cakto** (CAPI) e a Meta **atribuiu ao 03-avisos** com valor (no Gerenciador: colunas "Compras" Total + Valor; período tem de incluir o dia seguinte — a Meta contou em 23/12). O e-mail da **Cakto** para a cliente voltou ("caixa cheia ou indisponível", iCloud com dois "i": conferir se digitou certo); mensagem pronta para a dona mandar os links do app (`/a/<app_short_code>`) e do catálogo pelo WhatsApp. A chave do Resend em `.env.prod` só envia (não lê status) — ver entrega no painel do Resend. Campanha continua otimizando **Lead** (para otimizar por compra precisa de ~50 vendas/semana). **Dia 2 (2026-12-22, até 19h45):** R$ 17,39, 30 cliques (CPC 0,58), 12 prévias (~R$ 1,45), 0 checkout; 03-avisos levou 97%. **Teste ABO criado em 2026-12-22 (noite), ativo a partir de 2026-12-23 05:00:** a Meta só gastava no 03-avisos desde o início, então na CBO ficaram **pausados** 01, 02, 04 e 05 (só o 03-avisos segue, R$ 25/dia) e a campanha nova `[LASHAGENDA] Lash · Teste criativos · ABO · dez26` (id 120249498450430218) dá **R$ 10/dia a cada um** dos outros 4 (conjuntos `teste-01-pdf`, `teste-02-whatsapp`, `teste-04-noite`, `teste-05-img-pdf`; mesmos criativos, público, pixel/Lead e UTMs). Total ~R$ 65/dia. Julgar os criativos com 2–3 dias. Criada pela API em 2026-12-20 e **ativada pela dona** (começa 2026-12-21 às 05:00): **Dia 1 (2026-12-21, até 19h):** R$ 28,80 gastos, 48 cliques (CPC R$ 0,60), 37 visitas à página, **16 prévias reais** no banco (~R$ 1,80 cada; 43% de quem chega gera a prévia), 3 AddToCart/InitiateCheckout, **0 assinaturas**. Melhor que a referência do StudioMenu (CPC 0,84, lead 2,16). A Meta gastou o dia todo até ~14h e parou (pode passar até 75% do diário num dia; ficou em R$ 28,80 — normal). **03-avisos levou 88% do gasto** (12 prévias, os 3 checkouts); quase tudo no Instagram (Reels R$ 19,63/9 prévias; Feed IG R$ 5,73/4 prévias, o melhor); 20–34 anos. **Decisão da dona:** não mexer (aprendizado), deixar rodar mais dias para a Meta achar público comprador; conferir na Cakto os 3 checkouts (Pix/cartão não concluído); revisar em 2026-12-23 e com 5–7 dias (~R$ 125–175, 60–90 prévias) — se nenhuma assinatura, olhar o caminho prévia → pagamento (preço, página depois da prévia, checkout). **Prévia continua só com o nome** (sem e-mail/telefone, para não travar a geração) e **sem recuperar prévias no X1** por enquanto — decisão mantida em 2026-12-21. campanha `[LASHAGENDA] Lash · Prévias · CBO · dez26` (id 120249475391180218), objetivo Leads, **CBO R$ 25/dia**, menor custo. Um conjunto `lash-aberto` (id 120249475391270218): pixel LashAgenda Site, evento **Lead** (prévia gerada — com R$ 25/dia a compra não sai do aprendizado), público copiado da campanha que deu certo no StudioMenu ("Teste A/B Anual × Mensal · nov26": CPC ~R$ 0,84, lead ~R$ 2,16): mulheres 20–42, Brasil, interesses "Salões de beleza" + "Extensão de cílios", Advantage+ público desligado, posicionamentos automáticos, 7 dias clique. **5 anúncios** (`01-pdf`, `02-whatsapp`, `03-avisos`, `04-noite` = vídeos de `public/criativos-videos/`, fora do git; `05-img-pdf` = imagem `CT - IMG 01.png`), texto **curto** de `docs/marketing/TEXTOS_ANUNCIOS_F15_3.md`, um título por anúncio, CTA Saiba mais, aprimoramentos automáticos da Meta desligados (copiados da referência), página do Facebook do StudioMenu (sem Instagram próprio), link `https://www.lashagenda.com/lash` com UTMs `utm_source=meta&utm_medium=paid&utm_campaign={{campaign.name}}&utm_term={{adset.name}}&utm_content={{ad.name}}`. (A ideia antiga de dois conjuntos /lash × /lashc ficou para depois.) **Próximos passos:** olhar gasto/CPC/leads depois de 2–3 dias; na **primeira venda**, conferir o **Purchase** no Gerenciador de Eventos; com mais caixa, campanha **ABO** (~R$ 20 por criativo) com os vencedores. Criar campanha pela API: token de usuário que a dona gera no Explorador da Graph API (vence em ~1 h; permissões `ads_management`, `ads_read`, `business_management` bastaram) — usar só em variável/scratchpad, nunca em arquivo versionado. **Operação conferida em 2026-12-20:** páginas no ar (`/`, `/lash`, `/lashc`, `/privacidade`, `/entrar`, `/ativando`, catálogo), pixel na `/lash`, links Mensal/Anual da landing = os da Cakto (abrem), `CAKTO_PRODUCT_MAP` com os ids reais dos dois produtos, webhook respondendo, **nenhum erro** em `cakto_events`, compra real de ponta a ponta já feita em 2026-12-04 (`testegoogle`: ativou + e-mail; reembolso cortou) e do Pro em 2026-12-17; os "secret inválido" de 18/12 são o botão de teste (ping) da Cakto, sem segredo — inofensivos; `main` igual à `desenv` no código. **F15.2 concluída em 2026-12-20** (PRs #28, #29, #30): pixel **LashAgenda Site** (`1712220250455076`) em `NEXT_PUBLIC_META_PIXEL_ID` (Vercel, Production), só em `/`, `/lash`, `/lashc` (conferido: fora de `/privacidade`, `/c/`, catálogo, `/entrar`, `/app`). `autoConfig` desligado no código e na Meta (ela lia os botões e criava "Subscribe"). Eventos conferidos no Gerenciador: PageView, Lead, AddToCart e, da Cakto, InitiateCheckout; UTMs chegam ao link do checkout. Cakto: mesmo pixel no **Mensal** e no **Anual** (não no Pro), domínio `pixels.lashagenda.com` (CNAME → `pixels.cakto.com.br` na Vercel; `pixels` reservado como slug), tipo **API** com token verificado (navegador + servidor), Pix e boleto contam **quando pagos**. **Purchase** conferido na primeira venda (2026-12-22, servidor da Cakto, atribuído ao anúncio). Pixel antigo restrito `lash` (`1042165951490026`) não recebe nada do LashAgenda (só agendalotada, studiomenu e um checkout Kiwify). Privacidade avisa do pixel (PR #28). **Teste de plano (desde 2026-12-22 ~07h15): a página mostra só o Mensal** (antes, dias 21–22 cedo, Mensal + Anual); comparar com o dia 1 — detalhes no item "Teste de plano na página de venda" da lista de pendências. **F15.4 decidida (2026-12-10):** o StudioMenu não vira porta de entrada por enquanto; o LashAgenda é anunciado sozinho. Produção: `doniteste` é o estúdio de teste permanente (Liberado à mão). |
| **Fases concluídas** | F0, F1, F2, F3, F4, F5, F6, F7, F8, F9, F10, F11, F12 (F12: teste da usuária — instalar no celular, push de agendamento, +1 mês pelo admin — fica para os testes do fim; F11: teste do marco M3 pela usuária ainda a fazer — Vercel, Cakto de teste e Resend já configurados; F10: teste do marco M2 pela usuária ainda a fazer — "dia de trabalho" simulado; F9: teste da usuária da F9 ainda a fazer; F8: teste da usuária da F8 ainda a fazer; F7: teste da usuária da F7 ainda a fazer; F6: teste do marco M1 pela usuária ainda a fazer; F2: teste superficial da usuária ok em 2026-11-24; teste a fundo fica para a fase de testes) |
| **Bloqueios** | Nenhum |

## 2. O que existe no repositório

- Documentação: plano, decisões de produto, backlog futuro, playbook, este documento.
- `legacy/lashagenda-v1/`: código do v1, só referência.
- **App Next.js** (`src/`, `public/`, configs na raiz): base do StudioMenu (`desenv` @ `092022e`)
  já limpa (sem Asaas, upsells, X1, nichos, admin de marketing, formulário de onboarding,
  pixel) e com a marca LashAgenda (paleta do v1, ícones do v1, textos, domínio
  `lashagenda.com` em `lib/public-url.ts`). **Código já no modelo v2** (F2.2): nenhuma
  referência a `orders`/`order_services`. As telas ainda são as do StudioMenu; a camada de dados
  traduz o banco novo para o formato delas.
- **Camada de dados (F2.2):**
  - `types/studio.ts` — linhas do banco v2.
  - `lib/studio-access.ts` — regras centrais: `studioHasFeature` (sempre `true` no lançamento),
    prévia, acesso pago (`paid_until` + folga de 3 dias, liberação manual), `isBookingLive`.
  - `lib/studio-service.ts` — estúdio + serviços ↔ formato do catálogo/editor; criação de
    estúdio e slug pelo nome; dados do app da profissional.
  - `lib/service-format.ts` — texto do preço ("R$ 180", "A partir de…", "Sob Consulta")
    e da duração a partir dos números. `ProcedureItem` (catálogo/editor) já usa
    `price: number | null`, `price_from` e `duration_minutes` obrigatório (F3.1).
  - Editor visual (F3.3): preço com "a partir de", opções (variações) com id estável no
    salvar, "Mostrar no catálogo" (`services.active`) e "Cliente pode agendar online"
    (`bookable`). O editor carrega também os ocultos (`getCatalogBySlug(..., { includeInactive })`),
    porque salvar apaga o serviço que não veio na lista.
  - Serviços de exemplo (F3.4): os 6 do preset Lash (`data/niche-presets/lash`), com a
    Manutenção em 3 opções, gravados por `insertStudioServices` em todo estúdio novo (prévia
    ou compra direta). Fotos em `public/modelos/mosaico/assets/img/`.
  - `lib/scheduling/booking-service.ts` — cliente com dedupe por WhatsApp (guardado só com
    dígitos, sem o 55) — regras do número em `client-phone.ts` (F5.2: com o 9 do celular, acha
    cadastro antigo sem o 9, recusa número inválido) + agendamento + itens. `agenda-service.ts` monta o formato da Agenda.
- `docs/schema.sql`: **schema v2** (fonte da verdade do banco; 12 tabelas, travas e segurança).
- `docs/schema_studiomenu_base.sql`: schema do StudioMenu usado na F1 (só referência; já apagado do dev).
- `docs/referencias/prototipo-inicio-app.html`: protótipo aprovado do Início (base da F9.1).
- `scripts/dev-seed-studio.mjs` (F2.3): cria/recria no banco dev o estúdio `teste-lash`
  ("Fernanda Teste", liberado à mão, modo com aprovação) com 7 serviços (um "a partir de", um
  "sob consulta"), 2 variações, horários seg–sáb 09–18, almoço bloqueado e uma folga, 5
  clientes e 9 agendamentos (passados, cancelado, falta, histórico, futuros confirmados e
  aguardando). Rodar de novo recria os dados e **mantém o link mágico**. Recusa rodar fora do
  `lashagendav2-dev`. Uso:
  `node --env-file=.env.development.local scripts/dev-seed-studio.mjs`
- `scripts/test-availability.mjs` (F4.3): testes do motor de horários (almoço, bloqueios, folga,
  antecedência, janela, agendamento manual), sem banco nem servidor. Uso: `npm run test:availability`.
- `scripts/test-client-phone.mjs` (F5.2): regras do WhatsApp da cliente (55, 0, 9 do celular,
  fixo, inválidos).
- `scripts/test-client-appointment.mjs` (F5.4): prazo para a cliente cancelar e arquivo de
  agenda (.ics). `npm test` roda os cinco scripts de teste.
- Link único da cliente (F5.4): `/c/<slug>/agendamento/<manage_token>` (ver, adicionar à agenda,
  cancelar até `cancellation_notice_hours` antes). Recado pós-agendamento e prazo ainda sem tela
  (F10.2); no seed: recado preenchido e prazo de 24h.
- `scripts/dev-set-booking-mode.mjs` (F5.3/F5.5): troca o modo de um estúdio do dev (`auto` ou
  `aprovacao`) e liga/desliga o "ou agende pelo WhatsApp" (`whatsapp-on`/`whatsapp-off`) até
  existir a tela de regras (F10.2). Uso:
  `node --env-file=.env.development.local scripts/dev-set-booking-mode.mjs auto`
- Início (F5.6): card "Novidades das clientes" (`ClientActivityCard`, regras em
  `lib/scheduling/client-activity.ts`, testes em `scripts/test-client-activity.mjs`) com o que
  as clientes agendaram ou cancelaram pelo link nos últimos 3 dias. O push sai ao agendar e ao
  cancelar, mas só funciona com as chaves VAPID (ainda não configuradas — F12).
- Agenda (F6.1): `AgendaAppointment` traz os itens (serviço, duração, preço), origem e dados do
  cancelamento. A visão do dia lista "Cancelados neste dia" à parte (sem ocupar horário); o
  detalhe mostra cada serviço + total e o WhatsApp clicável. O mês continua sem cancelados.
- Clientes (F7.1): aba nova `app/[slug]/clientes` (barra: Início · Clientes · [Agenda] · Config).
  `lib/clients/client-list.ts` (puro: resumo de atendimentos — só `completed` conta —, busca sem
  acento por nome ou pedaço do WhatsApp, rótulos) e `lib/clients/client-service.ts` (lista
  paginada de 1000 em 1000; cadastro manual que avisa WhatsApp repetido em vez de reaproveitar).
  POST `/api/professional/clients` cria cliente (`source='manual'`, 409 `duplicate`).
- Perfil da cliente (F7.2): `app/[slug]/clientes/[id]` (dados, editar, excluir; id que não
  existe volta para a lista). `lib/clients/client-profile.ts` (puro: validação de nome, e-mail,
  nascimento e observações; idade). PATCH/DELETE `/api/professional/clients/[id]` (sessão do
  `slug`, cliente sempre filtrada pelo estúdio). Excluir só sem nenhum agendamento — com
  histórico devolve 409 `has_history` e a tela avisa (não há arquivar; o banco tem `RESTRICT`).
- Histórico da cliente (F7.3): no perfil, resumo (atendimentos, total gasto = soma do
  `amount_received` dos concluídos, faltas, próximo, último) e listas Próximos/Histórico, cada
  item levando ao dia na agenda (registro `origin='record'` não leva). `lib/clients/client-history.ts`
  (puro: `splitHistory`, `summarizeHistory`, `historyStatusLabel`), `getClientHistory` (até 500),
  `components/clients/ClientHistory.tsx`.
- Atendimento registrado (F7.4): "Registrar atendimento" no perfil (`RecordVisitSheet`) →
  POST `/api/professional/clients/[id]/records` → `booking-service.createRecord`
  (`origin='record'`, `completed`, ao meio-dia da data, recebido = total se vazio). Data só hoje
  ou antes, desde 2000 (`lib/clients/client-record.ts`). Não ocupa horário (a trava do banco
  ignora `record`). "Apagar registro" no histórico: DELETE `.../records/[recordId]`, só `record`.
  O histórico mostra a anotação da profissional (`notes`).
- Atalhos (F7.5): no detalhe do agendamento, "Ver cliente" → perfil (`AgendaAppointment.client_id`).
  No perfil, "Agendar" → `/agenda?cliente=<id>` abre o agendamento manual com ela escolhida
  (`getStudioClient`, só cliente do estúdio; id inválido abre a agenda normal).
- Ficha da cliente (F8.1/F8.2): página `app/[slug]/clientes/[id]/ficha` (`ClientSheetForm`, chips;
  sim/não com "não informado"), card com resumo no perfil. Campos/opções/chaves do v1 em
  `lib/clients/client-technical.ts` (puro: `cleanTechnical`, `readTechnical`, `technicalSummary`).
  `client_records.technical` via `lib/clients/client-sheet-service.ts` (confere a cliente no
  estúdio; upsert só da coluna `technical`, não toca `health`). PUT `/api/professional/clients/[id]/ficha`.
  Ficha e resumo com `ph-no-capture` (fora das gravações/cliques do PostHog). O resto do app
  continua gravado pelo PostHog — decisão da usuária em 2026-12-21 (gravar o app também; a
  ficha segue fora).
- Saúde e cuidados (F8.2): segunda aba da mesma página (aba é só estado, nunca vai para a URL).
  14 perguntas/chaves do v1 em `lib/clients/client-health.ts` (puro: `cleanHealth`, `readHealth`,
  `countHealthAlerts`; "reação alérgica" só com "já fez extensão" = Sim). Grava em
  `client_records.health` pelo mesmo PUT (`{ health }`; uma aba por vez, `saveClientSheetTab`).
  Card do perfil: "Saúde: N pontos de atenção" (sem o texto).
- Consentimento (F8.3): `client_records.consent_at`. Sem ele a aba de saúde fica travada (só o
  pedido de autorização, `lib/clients/client-consent.ts`), o PUT de saúde dá 409 `no_consent` e
  `getClientSheet` nem devolve `health`. POST/DELETE `/api/professional/clients/[id]/ficha/consent`;
  registrar de novo mantém a data; retirar apaga `health` (a técnica fica) — decisão a confirmar
  pela usuária. Ficha técnica não depende de consentimento.
- Ficha no atendimento (F8.4): `getSheetHighlights` (client-sheet-service) — resumo da técnica e
  só a CONTAGEM de pontos de atenção de saúde (com consentimento), das clientes na tela da agenda
  (segunda consulta na página, filtro pelo `studio_id` da cliente). Aparece no topo do
  `AppointmentDetailSheet` (link para a ficha, `ph-no-capture`). Texto de saúde nunca vai para a agenda.
- Filtro de fichas na lista (F8.5): `getStudioSheetStatus` (client-sheet-service) devolve por cliente
  só `{filled, healthAlerts}`; `matchesSheetFilter` (client-list) e chips Todas / Sem ficha / Com
  atenção no `ClientsClient` (`ph-no-capture`, filtro não vai para a URL), ícone âmbar ao lado do nome.
- Início / painel (F9.1): `inicio/page.tsx` + `components/inicio/InicioCards.tsx` — pendentes no
  topo, 4 números (`getInicioNumbers` em `lib/dashboard/inicio-service.ts`; contas puras em
  `inicio-numbers.ts`), agenda de hoje e ações rápidas. Faturado = `amount_received` dos concluídos
  (inclui registros do histórico, pela data); clientes novas = `created_at` no mês. As ações abrem
  a Agenda com `?abrir=novo|trancar` (o parâmetro sai da URL depois de abrir). O Início confere a
  sessão na própria página.
- Relatórios (F9.2): `app/[slug]/relatorios` (link no Início, fora da barra de abas) +
  `components/reports/ReportView.tsx`. Período na URL (`?periodo=`, `de`/`ate` no personalizado,
  máx. 2 anos); contas puras em `lib/dashboard/report.ts`, leitura em `report-service.ts`. Mesma
  regra do Início: registros do histórico contam como concluídos; receita e serviços mais feitos
  só dos concluídos. Gráfico só com CSS (por dia até 62 dias, senão por mês), sem lib nova.
- Meu negócio (F10.1): primeira seção da Config (`BusinessSection`), `PUT /api/professional/business`
  (`lib/studio/business-service.ts`; validação pura em `business-profile.ts`). Grava nas MESMAS
  colunas de `studios` que o editor do catálogo (owner_name, studio_name, whatsapp com 55,
  instagram sem @, address, maps_url). Foto continua só no editor do catálogo. Fora do tour da
  Config de propósito (passo novo reabriria o tour para quem já viu).
- Regras de agendamento (F10.2): seção da Config (`BookingRulesSection`, travada sem acesso pago),
  `PUT /api/professional/booking-rules` (`lib/studio/booking-rules-service.ts`; opções e validação
  puras em `booking-rules.ts`). Modo auto/aprovação, botão de WhatsApp, antecedência mínima,
  janela, prazo para cancelar e mensagem pós-agendamento. Aceita qualquer inteiro nos limites do
  banco (valor antigo fora das opções aparece como opção extra). "Desligar Agenda" segue como
  seção própria. Fora do tour da Config.
- Meu link (F10.3): seção da Config (`LinkSection`) — link, copiar, compartilhar, QR (`qrcode`
  1.5.4, gerado no servidor em `lib/studio/link-qr.ts`, sempre do link de produção), página de
  impressão `config/qr` e troca do slug (`POST /api/professional/slug`, `slug-service.ts`; regras
  puras em `slug-rules.ts`). Sem tabela de slugs antigos: o link antigo morre. A troca devolve o
  cookie de sessão do slug novo; o layout de `/app/[slug]` leva o endereço antigo (estúdio que
  não existe mais) ao slug da sessão válida; o aparelho migra as chaves `sm_*` do localStorage.
  Catálogo inexistente responde 200 com "Catálogo Não Encontrado" (herdado, não é 404).
- Conta e ajuda (F10.4): "Minha conta" mostra o e-mail do login vinculado
  (`lib/studio/account-service.ts`); e-mail já cadastrado entra com a senha digitada e vincula;
  sair sem acesso criado pede confirmação. Suporte: botão "Ver de novo as dicas do app" (apaga as
  chaves de tour/boas-vindas do slug). Número do suporte num lugar só: `lib/support.ts`.
  Notificações intactas (ligam na F12).
- Prévia (F11.1): criação, cookie, limite por IP, tema/modelo e limpeza diária já vinham do
  StudioMenu e foram conferidos. Novo: agendamento em modo demonstração — para estúdio em prévia
  não vencida, `api/scheduling/availability` e `api/scheduling/book` usam uma agenda de exemplo
  (`lib/scheduling/demo-booking.ts`: seg–sáb 9–12 e 13–19, 2 horários ocupados por dia, regras de
  estúdio novo) e a reserva responde `demo: true` sem gravar cliente/agendamento nem mandar push.
  `/c/[slug]` liga `booking_enabled` na prévia; o `BookingModal` mostra o recado de demonstração e
  esconde o WhatsApp (número de exemplo). Cron de limpeza não testado de verdade (sem `CRON_SECRET`
  local).
- Cakto (F11.2): webhook do StudioMenu já gravava certo em `studios`/`cakto_events`; testado por
  script com avisos simulados (aprovação com/sem `sck`, repetido, renovação, recusa, cancelamento,
  reembolso, aprovação atrasada pós-reembolso, produto fora do mapa, segredo errado). Anual R$ 197
  no Pix (pagamento único). Links do checkout vêm de `NEXT_PUBLIC_CAKTO_CHECKOUT_MENSAL`/`_ANUAL`
  (sem eles, os botões de assinar não levam a lugar nenhum). Local: `.env.development.local` tem
  `CAKTO_WEBHOOK_SECRET` inventado e `CAKTO_PRODUCT_MAP=teste-mensal:mensal,teste-anual:anual`.
  **Feito em 2026-11-27:** produtos de teste "LashAgenda Mensal (teste)" e "LashAgenda Anual
  (teste)" na Cakto, webhook "LashAgenda teste" apontando para a Vercel da `desenv` com
  `?x-vercel-protection-bypass=` (chave "cakto-webhook" em Deployment Protection → Protection
  Bypass for Automation), 6 eventos, só os 2 produtos de teste; variáveis no Preview. Evento de
  teste da Cakto chegou (`ignored`, produto de mentira). Produtos reais "LashAgenda Mensal" e
  "LashAgenda Anual" criados — **preços provisórios para a compra de teste (Mensal R$ 5,00);
  no fim dos testes a dona ajusta para R$ 22,90 e R$ 197 e cancela as assinaturas de teste**.
  Webhook "LashAgenda produção" → `https://www.lashagenda.com/api/billing/cakto-webhook`, só os 2
  produtos reais, 6 eventos; a chave secreta é **gerada pela Cakto** (não dá para escolher) e está
  no `.env.prod` e na Vercel (Production). Evento de teste conferido no banco de produção
  (`ignored`); ficaram 2 registros de teste em `cakto_events` da produção (inofensivos).
  Página de obrigado ("Upsell e Downsell") nos 4 produtos: reais → `https://www.lashagenda.com/ativando`,
  teste → endereço fixo da `desenv` + `/ativando`. Compra de teste real = teste do M3.
  `singleAnnualPlanTest` (R$ 127) em `data/landing-niche-content.tsx` não é usado — ver na landing.
- `/ativando` (F11.3): `ActivationScreen` + `api/preview/activation-status` já vinham do StudioMenu;
  testado o caminho prévia → aviso de pagamento simulado → sessão gravada → `/primeiros-passos`.
  Ajustados textos ("LashAgenda" em vez de "catálogo") e a fonte dos títulos (`font-serif-pro`).
  Sem pixel na página. Compra sem `sck` cria estúdio novo e a prévia fica "confirmando" — acesso
  pelo e-mail (F11.4); confirmar na compra de teste real se a Cakto manda o `sck`.
- E-mail de acesso (F11.4): conteúdo em `src/lib/access-email.ts` (puro, testado em
  `scripts/test-access-email.mjs`); envio em `email.ts` pelo Resend, só na primeira ativação
  (renovação não reenvia; falha não derruba a ativação, fica anotada no `cakto_events`).
  Remetente: `EMAIL_FROM`, ou `LashAgenda <acesso@lashagenda.com>` em produção, ou o de teste
  `onboarding@resend.dev` (só entrega para o dono da conta Resend). Links seguem `APP_ORIGIN`
  (padrão `https://lashagenda.com`; no Preview, `APP_ORIGIN` = endereço fixo da `desenv`).
  **Feito em 2026-11-27:** domínio `lashagenda.com` verificado no Resend (São Paulo; DKIM, `send`,
  `rsend`, DMARC no DNS da Vercel); chave `lashagenda-teste` no `.env.local` e no Preview, chave
  `lashagenda-prod` (só o domínio) na produção. Envio pelo `acesso@lashagenda.com` conferido.
- Primeiros passos (F11.5): 5 passos em `self-serve-onboarding.ts` (puro, testado em
  `scripts/test-self-serve-onboarding.mjs`; mesma ordem do e-mail). Marcam sozinhos: WhatsApp
  (na tela ou ao salvar o negócio na Config), serviços (algum `services.updated_at` mais de 2 min
  depois da criação do estúdio, ou "os de exemplo já servem"), horários (`business_hours`), acesso
  (`auth_user_id`), compartilhar (copiar/enviar). Fatos do banco em `self-serve-progress.ts`.
  Vídeos: `SELF_SERVE_STEP_VIDEOS` (vazio = sem vídeo). O card "Deixe seu studio pronto" do
  Início só aparece depois que os primeiros passos terminam.
- Acesso e login (F11.6): `POST /api/professional/create-access` cria a conta no Supabase Auth
  **sem e-mail de confirmação** (decisão da dona, 2026-11-27 — ela já está dentro do app) e
  vincula ao estúdio; e-mail já existente só vincula com a senha certa. Regras em
  `src/lib/auth/access-rules.ts` (senha mínimo 8). "Esqueci a senha" em `/entrar`:
  `POST /api/auth/password-reset` (resposta sempre igual; `generateLink` de recuperação + e-mail
  pelo Resend, em português) → `/entrar/nova-senha?token_hash=` → `POST /api/auth/password-update`
  (confere o link, grava a senha e já abre o app). Links dos e-mails usam `appOrigin()` em
  `email.ts` (nunca o `Host` da requisição). **Google desligado no Supabase de dev** — o botão
  existe mas dá erro até configurar o OAuth na F13 (decisão da dona).
- Plano no app (F11.7): card "Meu plano" (`CaktoPlanCard`) com em dia / renovação recusada /
  cancelada / vencido; botões de renovar vão ao checkout com o `sck` do estúdio (sem link
  configurado, caem no WhatsApp do suporte); `#plano` no Início. **Acesso vencido = app só
  leitura** (decisão da dona, 2026-11-27): `src/lib/access-guard.ts` (`lapsedResponse*`) em todas
  as rotas que gravam (403 `access_lapsed`); liberados entrar/sair, criar acesso, notificações,
  apagar cliente e retirar a autorização da ficha (LGPD). Faixa `LapsedBanner` em todas as telas
  (layout). Catálogo vencido/desativado: "Página em pausa" (sem falar de pagamento).
- Admin (F12.1): hub com Estúdios, Números, Avisos da Cakto e Showroom. `/admin/numeros`
  (`src/lib/admin/metrics.ts` puro + `metrics-service.ts`): pagantes, receita mensal estimada,
  prévias no ar, vencidos, liberados à mão, conversão 30 dias, tabela 7/30 dias e 14 dias.
  Prévias contadas pela tabela `preview_log` (só data/hora, sem dado da lead) — **migração
  `docs/migrations/20261127_preview_log.sql` ainda não rodada** (até lá a tela avisa "contagem
  parcial"). Lista de estúdios: filtro Vencidos, "Entrar no app", Detalhe (e-mail da compra,
  login criado, plano, origem, avisos da Cakto). Excluir estúdio apaga também o login (Auth).
  Sessão do admin assinada com a senha: trocar `ADMIN_PASSWORD` derruba as sessões. Admin com
  `noindex`.
- PWA (F12.2): manifest por estúdio (`/app/[slug]/manifest.webmanifest`, `id` fixo, só com
  sessão), ícones/splash do LashAgenda, `public/sw.js`. Botão "Instalar" do `PageTitleBar`:
  diálogo do Chrome quando existe; senão `InstallHelpSheet` (iPhone com iOS 26, Android pelo
  menu ⋮, navegador de dentro do Instagram/Facebook → abrir no navegador + copiar endereço).
  Detecção em `src/lib/pwa/platform.ts` (puro, com teste). Sem sessão em `/app/[slug]`: tela
  "Entre para abrir o app" com botão para `/entrar` (antes era "Link inválido", beco sem saída
  no app instalado). Instalar de verdade no celular só nos testes finais (precisa do app no ar).
- Notificações (F12.3): `sendPushToStudio` devolve `{configured, devices, sent}` (TTL 1 dia,
  urgência alta; 404/410 limpa a inscrição). `push-test` com limite 6/10 min e motivo na tela
  (sem chaves, aparelho não inscrito). Um aparelho = um estúdio (inscrever apaga o mesmo
  endpoint de outros estúdios). Sair da conta manda o endpoint e apaga a inscrição (só a do
  estúdio da sessão). `PushActivationFlow`: sem chave pública → "sendo preparadas"; iPhone sem
  app instalado → "Ver como instalar". Clique na notificação navega a janela do app já aberta.
  Chaves VAPID: as de dev no `.env.local` e no Preview; produção com chaves novas (2026-11-27).
- Telegram (F12.4): textos em `src/lib/telegram-messages.ts` (puro, com teste; nada de saúde).
  Avisos: prévia (resumido), nova assinatura, renovação recusada, cancelamento, reembolso/
  chargeback, **erro no webhook** (todo `result: error`) e segredo errado (1/h por rate limit).
  Fora da produção (`VERCEL_ENV`) sai marcado "🧪 [teste]"; timeout de 5 s. `TELEGRAM_API_BASE`
  só para teste local (ignorado em produção). Bot próprio **@LashAgendaAvisosBot** (2026-11-27),
  mesmo bot e chat no `.env.local`, no Preview e na produção; aviso de prévia conferido no local
  e na Vercel.
- **Landing (F15.1, 2026-12-15):** `src/components/self-serve-v2/` + `src/styles/landing-v2.css`
  (todo seletor sob a classe raiz `.lpv2`, keyframes com prefixo `lpv2-`). Uma página só,
  `SelfServeLandingPage`, em duas versões (`version`): **longa** em `/` e `/lash` (topo com a
  tabela riscada que vira catálogo → galeria de técnicas → cena do WhatsApp → "a cliente agenda
  pelo seu link" → simulador de agendamento → "Do outro lado, o seu App" com telas reais do app e
  dados de exemplo → gerador da prévia → planos → FAQ) e **curta** em `/lashc` (topo → gerador →
  planos; `noindex`, só anúncio). Entrada com rastreamento em `LashLandingEntry` (FbclidTracker +
  PostHogTracker com `variant`; visita = `landing_variant_view`; eventos do funil com `variant`).
  `/lash-nova` (antiga rota de teste) redireciona para `/lash`. Animações sem GSAP, só
  `transform`/`opacity`, pausam fora da tela, respeitam "reduzir movimento" e funcionam sem JS.
  Foto dos cílios em loop: `public/landing/cilios-faixa.webp` (`LashPhoto`). O simulador calcula
  os dias só no navegador (a página é gerada no build). A página anterior (2026-11-17) fica
  guardada, sem uso, em `src/components/self-serve/` + `data/landing-niche-content.tsx`. Pixel da
  Meta desde 2026-12-20 (F15.2, `MetaPixelTracker` em `LashLandingEntry`). `lashc` e `lash-nova` reservados como slug; `/lashc` no
  subdomínio de catálogo vai para o `www`.
- Segurança (F13, código): revisadas as 45 rotas (sessão/admin/segredo/rate limit), nenhum
  segredo no navegador, RLS conferido no banco dev com a chave pública (13 tabelas, storage e
  RPC fechados), ficha de saúde só sai do servidor na tela da ficha, isolamento entre estúdios
  testado (10 ações cruzadas barradas). `RESERVED_SLUGS` ampliado (55 nomes) com
  `scripts/test-reserved-slugs.mjs` (toda pasta de `src/app` e `public/` tem que estar lá);
  conferir de novo contra o DNS real na F13.2. Subdomínio de catálogo redireciona `/app`,
  `/entrar`, `/ativando`, `/lash`, `/lashc`, `/a`, `/e` para o `www` (308). `X-Frame-Options: DENY` em
  `/app`, `/entrar`, `/ativando` (além de `/admin`); `Permissions-Policy` bloqueia câmera,
  microfone, localização. Link mágico (`edit_token`) nunca vence, nem depois de criar e-mail e
  senha — **mantido assim por decisão da dona (2026-11-27)**. **Produção:** `ADMIN_PASSWORD` forte e
  `CRON_SECRET` definido (senão as limpezas diárias não rodam).
- Testes E2E em sequência estouram o limite de `scheduling-book` (f52 falha por isso): limpar
  `rate_limits` do banco dev antes de rodar os de agendamento.
- Páginas do app sem sessão: Início, Agenda, Clientes, Relatórios e Config conferem a sessão na própria página e não leem
  nada (o layout só esconde; sem isso os dados iam no HTML). Corrigido na F7.1.
- Trancar pela agenda (F6.6): tocar num horário livre pergunta Agendar/Trancar (trancar já vem
  com o trecho); tocar num trancado mostra período/motivo e Destrancar (bloqueio de vários dias
  sai inteiro, com aviso). Componentes em `components/agenda/SlotSheets.tsx`.
- Pós-atendimento (F6.5): concluir grava `amount_received` (padrão = total; `parseAmountReceived`),
  falta/desfazer limpam o valor; cancelar confirmado usa o modal da recusa (motivo + WhatsApp);
  remarcar em `/api/professional/appointments/[id]/reschedule` (mesmos itens e link, ignora o
  próprio agendamento no choque, mesma regra de encaixe da F6.4).
- Agendamento manual (F6.4): busca de cliente (`/api/professional/clients`), até 5 serviços com
  opções, anotação em `appointments.notes`. Choque nunca passa; fora do expediente/trancado
  responde `needsConfirmation` e só grava com `allow_outside_hours` (`instantProblem` em
  `availability.ts`). Serviço com opções exige a opção escolhida também no servidor.
- Aguardando (F6.3): confirmar/recusar só pelas mudanças de `lib/scheduling/appointment-actions.ts`
  (testes em `scripts/test-appointment-actions.mjs`); motivo da recusa gravado em `cancel_reason`
  e mostrado no link da cliente; WhatsApp de confirmação leva o link único, o de recusa leva o
  catálogo. Atualização condicional ao status (cliente cancelou ao mesmo tempo → 409).
- Catálogo (F5.5): com agendamento online ligado, `whatsapp_button_enabled` mostra também
  "ou agende pelo WhatsApp" no detalhe do serviço; com `agenda_paused` (Configurações →
  Desligar Agenda), só o WhatsApp.

### Ambientes

| | |
|---|---|
| **Node** | 22 (o `@supabase/supabase-js` atual quebra no Node 20). |
| **Banco dev** | Supabase `lashagendav2-dev` (ref `psixalpmgcuydqfxlrto`), **schema v2** (`docs/schema.sql`, aplicado em 2026-11-24). |
| **Banco prod** | Supabase `lashagendav2-prod` (ref `hqwiqdvbnbvzvebshkmv`, São Paulo, plano Free), `docs/schema.sql` aplicado em 2026-11-27; conferido por fora: 13 tabelas fechadas para a chave pública, RPC e envio de fotos barrados, bucket `catalog-assets` certo. A chave `service_role` apareceu num print no chat; **a dona decidiu não trocar (2026-11-27)**. |
| **Local** | `.env.development.local` (3 chaves do Supabase dev) + `.env.local` (segredos de sessão, senha do admin, VAPID, Telegram, Resend de teste). `.env.prod` (só na máquina da dona): as 17 variáveis de produção. Todos fora do Git. |
| **Vercel** | Projeto `lashagendav2` (time "doupsdigital's projects", Hobby), Node 22.x, Vercel Authentication ligado. **Preview:** variáveis do dev + Telegram, VAPID de dev, `RESEND_API_KEY`, Cakto de teste, `APP_ORIGIN`. **Production:** as 17 do `.env.prod` (banco prod, segredos novos, `ADMIN_PASSWORD` forte, `CRON_SECRET`, VAPID novas, Resend prod, Cakto real). **Produção no ar desde 2026-11-27** (PR #1, merge da dona): `www.lashagenda.com` (raiz → 308 → `www`), curinga `*.lashagenda.com` e `lashagendav2.vercel.app`, todos no projeto `lashagendav2`. Conferido por fora: páginas, cabeçalhos, admin com a senha de produção, robôs diários com `CRON_SECRET`, links reais da Cakto, prévia no banco de produção, subdomínio de catálogo (`/app` e `/entrar` → `www`, `/admin` 404). `RESEND_WEBHOOK_SECRET` só em Production (2026-12-23). |
| **DNS** | `lashagenda.com` com nameservers da Vercel desde 2026-11-27 (antes: Hostinger; a propagação pode levar até 1–2 dias). O projeto `lashagenda-v0` (v1) ficou sem domínio. Registros manuais: os 4 do Resend (`send` e `rsend` já em `RESERVED_SLUGS`); CAA automáticos. |
| **Preview fixo da `desenv`** | `https://lashagendav2-git-desenv-doupsdigital-s-projects.vercel.app` — catálogo em `/c/teste-lash`; app pelo link mágico `/api/professional/login?slug=teste-lash&token=…` (token impresso pelo script). No celular, logar na Vercel **antes** de abrir o link mágico (o redirect do login perde os parâmetros). |

## 3. O produto (resumo — detalhes em `docs/plano/DECISOES_DE_PRODUTO.md`)

LashAgenda v2: catálogo digital (experiência do StudioMenu) + agendamento automático ou com
aprovação + agenda + clientes + ficha técnica, só para lash designers autônomas. Plano único,
**R$ 24,90/mês ou R$ 197/ano**, vendido pela Cakto sem X1 (prévia pelo nome de 24h), com
**garantia de 30 dias** anunciada na página de venda desde 2026-12-21. Domínio
`lashagenda.com`, link da profissional `<slug>.lashagenda.com`.

## 4. Stack (alvo)

Next.js 16 + TypeScript + Tailwind (base copiada do StudioMenu, commit `092022e` da `desenv`)
· Supabase com acesso só pelo servidor · Vercel · Cakto · Resend · PostHog · Telegram · PWA +
Web Push.

## 5. Git

- Remoto: `https://github.com/doupsdigital/lashagendav2.git`.
- Branches: `main` (produção, protegida pela regra do playbook) e `desenv` (trabalho).
- Token do agente: `.env` → `GITHUB_TOKEN` (fora do Git), usado só na linha de comando do
  push.

## 6. Projetos relacionados (não mexer a partir daqui)

| Projeto | Onde | Observação |
|---|---|---|
| StudioMenu | `doupsdigital/studiomenu`, `studiomenu.art` | Em produção com clientes. Base técnica copiada na F1. |
| LashAgenda v1 | `legacy/lashagenda-v1/` (cópia) | Banco antigo apagado; um banco novo de teste foi criado em 2026-11-19 só para rodá-lo localmente e relembrar o produto. No arquivo `scripts/schema_novo_banco.sql` da máquina de trabalho, a URL do push ficou com o domínio repetido (`…supabase.co.supabase.co`) — irrelevante enquanto as Edge Functions não forem usadas. |

## 7. Pendências conhecidas

- [x] **Parte 2: plano Pro (R$ 39,90/mês)** — **em produção desde 2026-12-17 (PR #22)**. Decisões e
      etapas em `docs/plano/PARTE2_PLANO_PRO.md` (seção 11): ficha e relatórios no Pro, compra do Pro
      pela Cakto (`pro_mensal`, obrigado em `/pro-ativado`), tela `/app/<slug>/pro`, menu lateral ☰,
      slide de faturamento da landing trocado pelo Início. Compra-teste real com reembolso feita no
      `doniteste`. Vendido **só dentro do app**.
- [x] **Parte 2, recursos do Pro e vitrine (concluído em 2026-12-18):** D (sinal contra falta) **em produção desde 2026-12-18** (seção 12 de
      `PARTE2_PLANO_PRO.md`; SQL `20261218_sinal.sql` rodado no dev e na produção). H (cartão fidelidade) **em produção desde 2026-12-18** (PR #24; seção 13; SQL
      `20261218_fidelidade.sql` rodado no dev e na produção). Vitrine "Para você" **em produção desde 2026-12-18** (seção 6; sem
      SQL). **Com ela, os recursos planejados da parte 2 estão todos em produção.** A+B (lembrete de manutenção e clientes sumidas) foram para "Talvez no
      futuro" em 2026-12-18 — uma etapa por vez, quando a dona pedir. **Ainda não há
      assinante paga**; quando a primeira entrar, a dona avisa e a seção 10 de `PARTE2_PLANO_PRO.md` é
      atualizada.
- [x] **Bateria completa de testes end-to-end (2026-12-18)**, antes da primeira campanha: 500 casos
      sem navegador (compra, login, configuração, agendamento, agenda, clientes, Pro, segurança,
      vencido, rotinas, páginas, concorrência e volume), em `desenv`. **498 ok**; 2 achados baixos e 7
      observações, só registrados (código não mexido). Relatório:
      `docs/testes/RELATORIO_TESTES_E2E_2026-12-18.md`. Scripts em `scripts/e2e/` (`npm run test:e2e`;
      ver `scripts/e2e/README.md`). No banco de dev ficou o "Studio Cheio (teste)" (`/c/e2ejabfbj`)
      para olhar. Sugestão: corrigir A1 e A2 (pequenos) numa próxima rodada.
- [x] **PostHog configurado (2026-12-21)**: projeto antigo "LashBox" renomeado para **LashAgenda**
      (nuvem US); `NEXT_PUBLIC_POSTHOG_KEY` na Vercel (Production); gravação de sessões ligada (site
      e app; ficha fora); `lashagenda.com` e `www.lashagenda.com` em Web analytics domains e Heatmap
      capture URLs; painel **"LashAgenda — Vendas"** com "Visitas por versão da página"
      (`landing_variant_view` por `variant`) e o funil visita → `preview_submit` → `preview_created`
      → `checkout_click` (7 dias, por `variant`). Venda concluída se confere na Cakto/Admin.
- [x] `/ativando` passou a ligar o PostHog (2026-12-21, `ActivationScreen.tsx`, sem `reset()`): os
      eventos `activation_success`/`activation_slow`/`activation_no_session` agora chegam.
- [x] **Tutoriais animados no app — todos prontos e em produção (2026-12-21)**, um PR por tutorial.
      Animações montadas com os componentes **reais** do app (`src/components/tutorials/`), no lugar
      dos vídeos planejados no v1. Tela **Tutoriais** (menu lateral ☰; `/app/<slug>/tutoriais`),
      agrupada por momento de uso (`TUTORIAL_SECTIONS` em `src/lib/tutorials.ts`):
      - **Comece por aqui:** Instalar o app e ligar os avisos · Divulgar o seu link.
      - **Seu catálogo:** Editar um serviço · Adicionar um serviço.
      - **Agenda do dia a dia:** Aprovar um agendamento · Agendar uma cliente · Concluir
        atendimento ou marcar falta · Remarcar ou cancelar.
      - **Organizar sua agenda:** Horários de atendimento · Bloquear um horário ou folga · Regras
        de agendamento.
      - **Recursos Pro** (cartão no fim → `/app/<slug>/tutoriais/pro`, `pro: true` no registro):
        Ficha da cliente · Cartão fidelidade · Sinal contra falta.

      Como funciona:
      - Cada tutorial é uma cena em `src/components/tutorials/scenes/`, registrada em
        `lib/tutorials.ts` (título, segundos, etapas, botão "Fazer agora") e no `SCENES` do
        `TutorialPlayer`.
      - Padrão aprovado pela dona: ritmo lento (`PACE = 1.4`), legenda numerada que pulsa ao
        mudar, pontinhos de progresso, ✓ no fim e contorno dourado (`tut-glow`) no resultado.
      - As telas do app usadas nos tutoriais foram separadas em "view" sem estado (ex.:
        `ManualBookingView`, `AppointmentDetailView`, `RejectModalView`, `BookingRulesForm`,
        `ClientSheetLayout`/`SheetTabView`, `LoyaltyForm`, `DepositForm`), sem mudar o
        comportamento. Os botões ganharam `data-action`/`data-field`, que o roteiro usa.
      - **Regra:** mudança de UI/UX numa tela inclui conferir o tutorial dela
        (`PLAYBOOK_IA.md`, seção 4). Seletor que some avisa no console (`[tutorial] ...`).
        Tutorial novo só com funcionalidade nova; se for básico, colocar num grupo de
        `TUTORIAL_SECTIONS` (senão cai em "Mais tutoriais").
- [x] **Garantia de 30 dias na página de venda (2026-12-21, decisão da dona, por conta dela)**,
      junto com o preço dito antes da prévia ("a partir de R$ 24,90/mês"), depois do dia 1 da
      campanha. Análise e o que conferir em `docs/marketing/ANALISE_CAMPANHA_2026-12-21.md`.
      **Conferir na Cakto** se a garantia dos produtos Mensal e Anual está em 30 dias.
- [x] **Teste de plano na página de venda (2026-12-22)**: chave única
      `PLANOS_NA_PAGINA` em `src/lib/planos-na-pagina.ts` escolhe o que aparece em
      `/lash`, `/lashc` e `/`: `dois-planos` (Mensal simples + Anual em destaque),
      `plano-mensal` (só o Mensal, com as cores de destaque do Anual) ou `plano-anual`
      (só o Anual). Plano sozinho usa o selo "⭐ ACESSO COMPLETO"; a frase de preço do
      gerador e a dúvida do plano mensal seguem a chave. Componentes em
      `src/components/self-serve-v2/planos/`.
      A dona pede a troca ("mostre só o anual", "mostre os dois") — mudar só a chave.
      **Linha do tempo do teste:**
      - Até 2026-12-22 ~07h15: `dois-planos` (Mensal + Anual; dia 1 da campanha em
        `docs/marketing/ANALISE_CAMPANHA_2026-12-21.md`).
      - **2026-12-22 ~07h15 (PR do commit `1778563`): `plano-mensal` no ar.** Card Mensal
        com as cores de destaque e o selo "⭐ ACESSO COMPLETO".
      - **2026-12-22, logo depois (commit `e9c02ab`):** lista do Mensal nova — 1º item é a
        ancoragem **"Uma única manutenção no mês já paga o plano"** (negrito); "Pague pouco
        por mês…" trocado por "Aviso no celular a cada agendamento"; emojis (💰 🔗 📅 🔔 ⚡)
        no lugar do ✓ nos dois cartões. Para a análise, contar o teste do Mensal a partir
        daqui (a página mudou duas vezes na mesma manhã, com minutos de diferença).
      - 2026-12-22 (commit `d4d6ec3`): Anual ganhou a ancoragem **"Sai por menos que 1
        aplicação de Volume Brasileiro"**, e "Pix" + "ativação" viraram uma linha. Não
        aparece enquanto o modo for `plano-mensal`.
      - **O que comparar com o dia 1:** cliques em "Ativar" (`checkout_click`/AddToCart),
        InitiateCheckout na Cakto e compras, por prévia criada. O Mensal sozinho mede se o
        preço baixo por mês destrava a compra; o próximo passo pode ser `plano-anual` ou
        voltar a `dois-planos`, decisão da dona.
- [x] **Teste do tema Luxury (no ar desde 2026-12-22, merge dos commits `9937a23` +
      `f6b30f1`)**. Ideia da dona: no StudioMenu a versão mais usada pelas clientes era a
      Luxury (escura com dourado). **Landing** (`/lash`, `/lashc`, `/`): abre sempre no
      **Rosé**; um medalhão no canto do topo (rosa ↔ coroa, gira 360° ao tocar; mãozinha
      pulsando, com "Clique" só no computador) troca a página inteira, mockups incluídos,
      para Luxury. A escolha fica no aparelho (`localStorage` `lp_theme`; `?tema=luxury`
      abre já no Luxury) e a **prévia gerada sai no tema escolhido**. A faixa diagonal do
      canto ficou escondida (teste da dona; voltar é tirar a regra no fim de
      `src/styles/landing-luxury.css`). **App:** tema Luxury em todas as telas e tutoriais;
      cada profissional escolhe em Configurações → "Aparência do app" (`studios.app_theme`,
      padrão `rose`, migração `20261222_app_theme.sql` rodada em dev e prod); o catálogo
      continua com o tema próprio (`theme_variant`). Código: `LandingThemeToggle.tsx`,
      `src/styles/landing-luxury.css`, `src/styles/app-luxury.css` (cores do app viraram
      variáveis CSS no `tailwind.config.js`/`globals.css`), `src/lib/app-theme.ts`.
      **Como medir (PostHog):** todo evento do funil leva `landing_theme` (`rose`/`luxury`)
      e cada toque no medalhão gera `landing_theme_switch`. Comparar, por tema: quantas
      trocam para Luxury, prévias criadas e cliques em "Ativar". **Atenção:** roda junto com
      o teste "só o Mensal" (mesmo dia) — na análise, separar por `landing_theme` em vez de
      comparar com o dia 1. Falhas pequenas conhecidas no Luxury do app: listras dos
      horários bloqueados na linha do dia ficam fracas; bolinha dos interruptores escurece.
- [x] **Prévia editável, parte 1 (no ar; merge em 22/12 às 10:46, commit `7a5320a`)**. Hipótese: na prévia ela só digitava o nome e via serviços de exemplo, sem nada
      dela ali. Agora quem criou a prévia edita nome, preço, duração e mostrar/esconder de cada
      serviço (e preço/duração das opções da Manutenção), por 24h; o que ela mudou continua
      depois de pagar. **Só edita no navegador que criou** (cookie `sm_preview`), dentro da
      janela do celular na página de vendas; quem recebe o link, e o subdomínio dela, só veem.
      WhatsApp, fotos e serviço novo ficam de fora. Botões "Ativar" viraram "Publicar meu
      catálogo"; na oferta e no cartão "Ficou lindo" o link virou o botão "Ver meu catálogo →",
      que abre a prévia por cima da página (`PreviewLinkPill`).
      Código: `api/preview/service`, `lib/preview-edit.ts` (puro, `scripts/test-preview-edit.mjs`),
      `lib/preview-owner.ts`, `PreviewServiceModal.tsx`, `PreviewCatalogClient.tsx`.
      **Como medir (PostHog):** `preview_edit_open`, `preview_edit_saved`,
      `preview_reveal_open` (`from`: `creation`, `generator_link`, `offer_link`) e `edited` em
      `activate_click` e `checkout_click`. Depois do merge, evitar mexer na página por alguns
      dias. **Checkouts do dia 1 (a dona conferiu
      na Cakto):** as 3 saíram sem tentar pagar — nem Pix gerado, nem cartão recusado.
      **Parte 2 (não começada):** fotos na prévia, com limite de envio e limpeza das vencidas.
- [x] **Faixa "Preço de lançamento" no cartão Mensal (no ar; merge em 22/12 às 11:06, commit
      `d79906b`)**: avermelhada, no lugar da caixa "Cancele quando quiser" (que desceu
      para a lista de benefícios). Texto: "Esse valor vai subir em breve. Assine agora e garanta
      o seu enquanto for assinante." **São compromissos da dona:** o Mensal vai subir (data e
      valor ela decide) e quem já assina continua em R$ 24,90. Sem data na página de propósito.
      Quando subir: trocar `src/lib/pricing.ts` junto com a Cakto e rever a faixa (`cards.tsx`).
      Não usar R$ 39,90, que é o preço do Pro. **Na análise:** entrou no mesmo dia da prévia
      editável; separar pelo horário do merge.
- [x] **Prévia sem a tela "Informações importantes" (no ar; merge em 22/12 às 12:16, commit `420759e`)**:
      a prévia grátis mostra só capa, serviços e contato. Os itens continuam no banco e aparecem
      quando ela ativa; editor e catálogos pagos não mudam (`CatalogLayout.tsx`, `!previewMode`).
      Junto: no Luxury, a transição "Criando seu catálogo…", a janela de editar serviço e o aviso
      "Deixe com a sua cara" seguem o tema (`.lm-preview-luxury` em `visual-editor.css`).
- [ ] **Faixa "Não é sistema de salão" na landing (2026-12-22, ok da dona; vai ao ar no
      merge da PR)**: logo depois do topo, em `/lash` e `/lashc`. "É pra você, Lash Designer que
      atende sozinha", com título letra a letra (`SoloStatement.tsx`) e a foto do Mega
      Volume desfocada atrás do texto (`public/landing/olho-fundo.webp`). Sem o leque de
      cílios: a dona não gosta dele.
- [x] **Origem do anúncio até a assinatura (no ar desde 2026-12-23 15:37, PR #71, commit `2f3ce69`).** A prévia guarda campanha, conjunto,
      anúncio e o código do clique (`studios.ad_origin`); os botões de assinar do app e os e-mails do teste levam isso à Cakto só
      enquanto ela nunca pagou (`studioCheckoutRef`). Admin → Números → "Por anúncio": prévias dos últimos 90 dias e quantas viraram
      teste e assinatura (`preview_log`: `origin`, `trial_at`, `paid_at`; sem dado da lead, continua depois da limpeza). Conta só
      as prévias criadas depois do merge. App continua sem pixel; a Meta, por padrão, só atribui compra até 7 dias após o clique,
      então para comparar anúncios vale o admin. SQL `20261223_origem_anuncio.sql` rodado no dev e em produção.
      **Falta ver** a primeira prévia real com origem gravada (até 15:37 de 23/12 só havia prévias antigas). Se quase todas
      aparecerem como "Sem anúncio identificado", conferir os parâmetros de URL dos anúncios.
- [x] **Teste grátis de 7 dias, junto com "Assinar agora" (no ar desde 2026-12-23 10:01, PR #65,
      commit `826b807`)**. Checkout da Cakto conferido pela dona em produção. Regras em `docs/plano/DECISOES_DE_PRODUTO.md` (seção 4).
      - **Banco:** `docs/migrations/20261223_teste_gratis.sql` (rodada em dev e prod).
      - **Como funciona:** `plan_status = 'trial'` com `paid_until` = fim do teste, sem folga.
        `hasPaidAccess` inclui o teste; onde teste ≠ pagante, usar `isTrialStudio`. Começa em
        `POST /api/preview/start-trial` (prévia deste navegador + e-mail + WhatsApp). Limite de 40 fotos.
      - **Liga/desliga:** `src/lib/teste-gratis.ts` (quem já começou continua).
      - **Medição:** PostHog `trial_open`, `trial_error`, `trial_started`; pixel `StartTrial`; em
        /admin/numeros, "Em teste grátis" e "Teste virou assinatura". Avaliar só depois que as
        primeiras turmas completarem os 7 dias. **Descontar dos números:** `testecakto` (teste da dona).
      - **Testes:** `scripts/test-trial-rules.mjs` e `scripts/e2e/12-teste-gratis.mjs` (46 casos).
- [x] **"Para você" na barra e Clientes no Início (no ar desde 2026-12-23, PRs #68, #69 e #70).** Barra: Início, Catálogo, (Agenda),
      Para você, Config. No Início, o cartão "Clientes" (total) ficou no lugar de "Faturado hoje". A tela "Para você" e o cartão no fim do
      Início abrem o mesmo painel animado (`src/components/for-you/`); regras do cartão em `src/lib/for-you-pick.ts`. Fora de produção,
      `?paravoce=lashbox` no Início mostra o cartão sem as regras. Demonstração da página de venda e tutoriais no novo formato.
      - **Chave por produto:** `available` em `src/lib/for-you-products.ts`. Sem nenhum ligado, somem tela e cartão, e Clientes volta à barra.
      - **Manual da Lash (R$ 19,99) e LashBox (R$ 19,90/mês): ligados.** Os bancos estavam só pausados; reativados pela dona, com código por
        e-mail e entrada no app conferidos por ela em 23/12. A venda automática não foi testada de novo (a dona confirmou que já funcionava).
        Compras de teste no banco dos dois: `kiwify_order_id` / `kiwify_subscription_id` = `teste-dona`.
      - **Agenda Lotada (R$ 37): ligada.** Banco refeito do zero em 23/12 (não tinha clientes): projeto `agendalotada`, ref
        `bbrzvlgqgmnjqocavgrd`, Supabase da conta lashhubapp (org Lash Hub); e-mail pelo Resend da conta donidevrs. Conferidos: código por e-mail,
        entrada, progresso salvo e aviso de teste da Kiwify com o token certo. Compra real não testada. O banco antigo
        (`bybnteosizgqaglxcnkn`, pausado na conta do LashAgenda) não é mais usado.
      - **Repositório `agendalotada`:** atualizado em 23/12 (commit `8b93097`): banco novo na documentação, função de login e permissões.
      - **Supabase grátis pausa projeto com pouco uso** (avisa por e-mail antes): pausado, quem compra fica sem acesso. Vale para os três.
      - Nenhuma venda aconteceu enquanto os bancos estavam pausados (conferido pela dona em 23/12).
      - **Pequeno, em aberto:** no app do Manual, o LashBox ainda aparece a R$ 22,90 (o certo é R$ 19,90).
- [x] **Lembretes do teste grátis (no ar desde 2026-12-23 10:21, PR #66, commit `589767f`)**. Rotina `/api/cron/trial-reminders`, todo dia
      entre 10h e 11h: dia 2 (ajuda a usar), dia 5 e último dia (direto ao checkout). Para quando ela
      assina. Migração `20261223_teste_gratis_lembretes.sql` (`trial_reminder_sent`), rodada em dev e prod.
      Rotina ativa na Vercel (3 no total). **A conferir em 24/12, 10h–11h:** primeiro lembrete real, no
      e-mail do `testecakto`. A Vercel marca Cron Jobs como "legacy" (troca automática para Schedules
      depois de 30/06/2027): nada a fazer agora. Testes: `test-trial-rules`, `test-access-email` e `scripts/e2e/13-lembretes-teste.mjs`.
- [x] **Limpeza dos testes não assinados (no ar desde 2026-12-23 10:39, PR #67, commit `bb56da9`)**.
      O que ela montou fica guardado 30 dias depois do fim. No 23º dia sai o aviso por e-mail (rotina das
      10h, que grava `trial_delete_at`); no 30º, a rotina `cleanup-previews` apaga estúdio, fotos e
      login (`src/lib/trial-cleanup.ts`). Sem aviso, nada é apagado; quem pagou ou foi liberada à mão
      nunca é. Fotos citadas por outro estúdio ficam (a pasta tem o nome do link, que pode mudar de dona).
      Cada exclusão vira um evento `trial_deleted` sem dados, para os Números continuarem certos.
      Migração `20261223_teste_gratis_limpeza.sql`, rodada em dev e prod. Primeiro aviso real: por volta de 22/01/2027. Teste: `scripts/e2e/14-limpeza-teste.mjs`.
- [x] **Entrega do acesso: WhatsApp e e-mail que não chegou (no ar desde 2026-12-23, PR #64,
      commit `d5360cd`)**. Motivo: na primeira venda dos anúncios, a caixa da cliente recusou o
      e-mail da Cakto e ela precisou chamar no WhatsApp. O "e-mail enviado" do nosso aviso só
      diz que o Resend aceitou, não que chegou.
      - **Botão no aviso de venda do Telegram** ("Enviar acesso no WhatsApp", só na primeira
        ativação): abre `/admin/entregar/<slug>`, atrás da senha do admin, com o celular da
        compra e a mensagem pronta (`src/lib/access-whatsapp.ts`). O link de acesso funciona
        como chave: **nunca** vai no texto do Telegram. O envio é um toque da dona.
      - **Aviso de e-mail que não chegou:** o Resend chama `/api/email/resend-webhook`
        (`bounced`, `delivery_delayed`, `failed`, `suppressed`) e vira aviso no Telegram com o
        mesmo botão. Assinatura conferida com `RESEND_WEBHOOK_SECRET` (Vercel, só Production);
        sem ela responde 401. O endereço no Resend tem que ter `www` (sem `www` dá 308).
        Testado em produção com `bounced@resend.dev`: o aviso chegou.
      - Testes: `scripts/test-email-delivery.mjs` (no `npm test`).
      - **Adiado pela dona:** envio automático pelo WhatsApp oficial da Meta (sem depender do
        toque, útil de madrugada). Precisa de um número separado do suporte, que ela não tem
        agora; retomar só se for necessário. Não usar API não oficial (risco de bloqueio).

- [x] Criar o projeto Supabase `lashagendav2-dev` (usuária) — atenção ao limite de 2 projetos
      ativos no plano grátis.
- [x] Ter um clone do StudioMenu na estação onde a F1 for feita.
- [x] Decidir na F1.4: paleta do app → **v1** (2026-11-24; ver `DECISOES_DE_PRODUTO.md`, seção 7).
- [x] Decidir na F5.1: vários serviços no mesmo agendamento → **sim, até 5** (2026-11-24).
- [x] Decidir na F6.2: visão "semana" → **não entra** (2026-11-25; Dia + Mês bastam).
- [x] (Corrigido na F9.1: o `ProductTour` espera as boas-vindas fecharem, `lib/welcome-gate.ts`.)
      Bug herdado do StudioMenu (visto no preview em 2026-11-24): no primeiro acesso ao app, os
      tooltips do `InicioTour` ("Agendamentos de hoje", "Aguardando confirmação", "Seus próximos
      passos") aparecem **por cima da tela de boas-vindas** (`WelcomeOnboarding`), apontando
      para coisas escondidas atrás dela. O tour deveria esperar as boas-vindas terminarem.
      Corrigir junto com o Início novo (F9.1) ou antes, se atrapalhar os testes.
- [ ] Herdado do StudioMenu, a resolver nas fases indicadas (anotado na F2.2):
  - ~~**F10:** `min_notice_minutes` e `booking_window_days` sem tela~~ — resolvido na F10.2.
  - ~~**F11:** preço anual exibido ainda é R$ 127~~ — resolvido na F11.2 (R$ 197, Pix).
  - **F12:** `/admin/catalogos` virou uma lista enxuta (status, links, +1 mês/ano, liberar à
    mão, desativar, excluir). Saíram o "Cadastrar serviços com IA" (`extract-catalog`,
    `replace-services` — ferramenta do X1, que o v2 não usa) e os controles de preço/plano
    do StudioMenu.
