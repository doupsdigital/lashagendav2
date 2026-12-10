# Roteiro de testes — F14 (marco M4 "No ar")

Para a dona testar o LashAgenda v2 **em produção** (`www.lashagenda.com`), no celular, como se
fosse uma profissional de verdade e as clientes dela. Junta num caminho só os testes que
ficaram pendentes das fases F2 a F13 (M1, M2, M3 e os testes da F7 a F13).

**Como me contar o resultado:** para cada cenário, mande o número + **ok** ou **problema**. Se
for problema, diga o que esperava, o que aconteceu e, se der, mande um print. Pode mandar
vários de uma vez. Correções vão pela `desenv` → `main`, como sempre.

---

## 0. Antes de começar

| | |
|---|---|
| **Celular principal** ("da profissional") | o seu. De preferência teste os blocos A–E num **iPhone** e repita o bloco C (instalar + notificações) num **Android**, se tiver um à mão. |
| **Segundo aparelho** ("da cliente") | outro celular, ou o computador numa **janela anônima**. Sem login nenhum. |
| **E-mail** | um que você abre no celular. É para onde vão o acesso e o "esqueci a senha". |
| **Telegram** | aberto no **@LashAgendaAvisosBot** — os avisos de produção chegam **sem** o 🧪. |
| **Admin** | `www.lashagenda.com/admin`, com a `ADMIN_PASSWORD` do `.env.prod`. |
| **Cakto** | produtos reais com preço provisório (Mensal **R$ 5,00**). A compra é de verdade; o reembolso fica no bloco G. |

**Antes do bloco B:** o DNS novo precisa ter chegado no seu celular. Teste abrindo
`https://teste-lash.lashagenda.com` — se aparecer "Catálogo Não Encontrado" (com a marca
LashAgenda), está pronto. Se o navegador disser que o site não existe, espere algumas horas.

---

## A. De visitante a assinante (M3)

| # | O que fazer | O que deve acontecer |
|---|---|---|
| A1 | No celular, abra `www.lashagenda.com/lash` e gere a prévia com **seu nome profissional** (ex.: "Doni Teste"). | Animação curta e o catálogo de exemplo com o seu nome. Chega no Telegram "✨ Nova prévia: …". |
| A2 | Na prévia, troque o **tema** e o **modelo** do catálogo. | O catálogo muda na hora, sem sair da prévia. |
| A3 | Na prévia, toque num serviço e faça o **agendamento de demonstração** (nome e WhatsApp inventados). | O formulário é igual ao da cliente (pede nome e WhatsApp), mas nada é gravado: a tela final mostra "Isto é uma demonstração", sem botão de WhatsApp. |
| A4 | Recarregue a página. Depois toque em **Criar com outro nome** e digite o **mesmo nome** do A1. | Ao recarregar, a página lembra da prévia ("Ativar meu catálogo" / "Ver meu catálogo"). Com o mesmo nome, volta a **mesma** prévia, sem aviso novo no Telegram. |
| A5 | Toque para **ativar** o plano **Mensal** → paga na Cakto (cartão). Use o seu e-mail. | Checkout da Cakto com "LashAgenda Mensal" e R$ 5,00. Nada de saúde no texto da página de pagamento. |
| A6 | Depois de pagar, espere. | A Cakto leva para `/ativando`, que mostra "confirmando" e abre o **app sozinha**, já nos **Primeiros passos**. Chega no Telegram "Nova assinatura — Mensal". |
| A7 | Abra o seu e-mail. | E-mail de **acesso@lashagenda.com**, em português, com o link do app. O link abre o app logado. |
| A8 | Faça os **Primeiros passos**: confirme o WhatsApp, coloque serviços e preços, horários, compartilhe o link. Deixe "criar acesso" para o A9. | Cada passo fica marcado como feito. |
| A9 | Em **Config → Conta**, crie o acesso com **e-mail e senha** (mínimo 8 caracteres). | Acesso criado, sem pedir confirmação por e-mail. O passo "Crie seu acesso" fica marcado. |
| A10 | **Saia da conta** (Config). Entre de novo em `www.lashagenda.com/entrar` com e-mail e senha. | Volta para o app, no seu estúdio. |
| A11 | Saia de novo. Em `/entrar`, use **"Esqueci a senha"** → abra o e-mail → crie uma senha nova. | E-mail chega; o link abre a tela de nova senha; depois de salvar, já entra no app. |
| A12 | Abra o link do **e-mail de acesso** (o do A7) de novo, já deslogada. | Entra no app (o link mágico não vence — decisão sua). |

## B. O catálogo e o link (F3, F4, F10, F13)

| # | O que fazer | O que deve acontecer |
|---|---|---|
| B1 | No app, aba **Catálogo**: crie um serviço com **opções** (ex.: Manutenção → Fio a fio / Volume russo, cada uma com duração e preço), com foto. Edite outro: preço "a partir de" e um "sob consulta". | Salva; fotos aparecem; a ordem e as categorias ficam como você deixou. |
| B2 | Em **Config**, preencha o negócio (nome, frase da capa, endereço, Instagram). | Aparece no catálogo. |
| B3 | Em **Config → Meu link**, copie o link `seunome.lashagenda.com` e abra no **aparelho da cliente**. | O seu catálogo, com tudo do B1/B2. **Este é o teste da F13.** |
| B4 | Em **Config → Meu link**, abra o **QR code**. Aponte a câmera do outro aparelho. | Abre o seu catálogo. |
| B5 | Em **Config → Horários**, coloque um dia com **pausa de almoço** (ex.: 9h–12h e 13h–18h) e marque uma **folga** num dia da semana que vem. | Salva. |
| B6 | No aparelho da cliente, escolha um serviço e veja os horários do dia com almoço e do dia de folga. | Nenhum horário no almoço; o dia de folga não oferece nada; serviço longo não aparece colado no fim do expediente. |

## C. App no celular e notificações (F12)

| # | O que fazer | O que deve acontecer |
|---|---|---|
| C1 | No app, toque em **Instalar app** e siga o passo a passo (iPhone: Compartilhar → Adicionar à Tela de Início; Android: Instalar). | Ícone do LashAgenda na tela inicial; abre sem a barra do navegador, já logada. |
| C2 | Dentro do app instalado, ative as **notificações** e toque em **testar**. | Chega uma notificação de teste no celular. |
| C3 | Abra o app pelo link num navegador **dentro do Instagram/WhatsApp**. | Aparece a orientação de abrir no navegador de verdade (com botão de copiar o endereço). |

## D. A cliente agenda (F5)

Use o **aparelho da cliente**, sem login.

| # | O que fazer | O que deve acontecer |
|---|---|---|
| D1 | Com o agendamento **automático** (Config → regras de agendamento), agende um serviço com **opção** pelo `seunome.lashagenda.com`. | Agendamento confirmado na hora, com link único. **Notificação chega no seu celular** (app instalado). |
| D2 | Mude para **"com aprovação"**. Agende de novo, outro horário. | Para a cliente: "aguardando confirmação". No seu app: aparece em **aguardando** no Início/Agenda. |
| D3 | No app, **confirme** o D2. Toque em mandar pelo WhatsApp. | Mensagem pronta com o link único da cliente. O link mostra "confirmado". |
| D4 | Agende um terceiro horário e **recuse** pelo app, com um motivo. | O link da cliente mostra recusado com o motivo. |
| D5 | Pelo link único, a cliente **cancela** um agendamento com mais de 24h de antecedência. | Cancela; o horário volta a ficar livre no catálogo. |
| D6 | Tente cancelar pelo link um agendamento **daqui a menos de 24h**. | Não deixa cancelar pelo link; orienta falar com você. |
| D7 | Abra o catálogo em **duas abas** (ou dois aparelhos) e tente agendar **o mesmo horário** ao mesmo tempo. | Só um consegue; o outro recebe aviso de horário ocupado. |
| D8 | Agende com o mesmo WhatsApp digitado de outro jeito (com/sem parênteses, espaço, traço). | Em **Clientes**, continua **uma** cliente só, com os dois agendamentos. |
| D9 | Tente agendar para **daqui a 1 hora** e para **daqui a 3 meses**. | Não oferece (antecedência mínima de 2h e janela de 60 dias, se você não mudou). |

## E. Dia de trabalho (M1, M2)

| # | O que fazer | O que deve acontecer |
|---|---|---|
| E1 | Na **Agenda**, crie um agendamento **manual** para uma cliente nova, com 2 serviços. | Aparece na agenda com a duração somada. |
| E2 | Tente encaixar um manual **em cima** de outro horário ocupado. | Não deixa (choque de horário nunca passa). |
| E3 | Crie um manual **fora do expediente**. | Pergunta se tem certeza; deixa se você confirmar. |
| E4 | **Remarque** um agendamento para outro dia. | Muda de dia; o link da cliente mostra o horário novo. |
| E5 | **Conclua** um atendimento com **desconto** (valor recebido menor que o total). | Fica concluído com o valor que você digitou. |
| E6 | Marque outro como **falta**. | Fica como falta; não entra no faturamento. |
| E7 | **Tranque** um horário livre tocando nele na agenda. Depois destranque. | Some do catálogo enquanto trancado; volta ao destrancar. |
| E8 | Veja a agenda em **dia** e em **mês**. | Os agendamentos aparecem nos dois. |

## F. Clientes, ficha e números (F7, F8, F9)

| # | O que fazer | O que deve acontecer |
|---|---|---|
| F1 | Em **Clientes**, busque uma cliente pelo nome e pelo WhatsApp. | Encontra pelos dois. |
| F2 | Abra a cliente: veja o **histórico** e o **total gasto**. Registre um **atendimento antigo** (data do mês passado). | O atendimento antigo entra no histórico e no total. |
| F3 | Abra a **ficha**: dê a autorização da cliente e preencha a ficha técnica e a de saúde, **pelo celular, cronometrando**. | Dá para preencher em menos de 2 minutos. Salva. |
| F4 | Abra o próximo agendamento dessa cliente. | Mostra o resumo da ficha (técnica e os alertas). |
| F5 | **Retire a autorização** da ficha (use uma cliente de teste — isso apaga de verdade). | As respostas de saúde são **apagadas**; a ficha técnica fica. |
| F6 | No aparelho da cliente, olhe o catálogo e o link do agendamento dela. | **Nada** da ficha aparece fora do app. |
| F7 | Confira o **Início** e os **Relatórios** (hoje / mês). | Os números batem com o que você fez nos blocos D e E (concluídos, desconto, falta). |

## G. Dinheiro e acesso (F11, F12)

| # | O que fazer | O que deve acontecer |
|---|---|---|
| G1 | Em `/admin` → **Números**. | Mostra 1 pagante, a receita do mês, as prévias. |
| G2 | Em `/admin` → **Avisos da Cakto**. | Aparece a compra do A5 como processada. |
| G3 | Na **Cakto**, faça o **reembolso** da compra do A5. | Chega no Telegram "Reembolso — acesso cortado". |
| G4 | Abra o seu catálogo no aparelho da cliente. | **"Página em pausa"**, sem falar de pagamento. |
| G5 | Abra o app. | Faixa avisando que o acesso venceu; dá para **ver** tudo, mas não para mudar nada. Card **Meu plano** mostra como renovar. |
| G6 | No `/admin` → **Estúdios**, filtro **Vencidos**, ache o seu e toque em **+ 1 mês**. | O app volta ao normal e o catálogo volta a abrir. |
| G7 | No admin, **Desativar** e depois **Reativar** o estúdio. | Desativado: catálogo em pausa. Reativado: volta. |
| G8 | No admin, abra o detalhe do seu estúdio e o botão que **abre o app como ela**. | Abre o seu app (para suporte). |

## H. Login com Google (quando estiver configurado)

| # | O que fazer | O que deve acontecer |
|---|---|---|
| H1 | Em **Config → Conta**, vincule o **Google**. | Volta para o app com o Google vinculado. |
| H2 | Saia e entre em `/entrar` com **Entrar com Google**. | Entra no seu estúdio. |
| H3 | Em `/entrar`, tente **Entrar com Google** usando uma conta Google que **não** tem estúdio. | Não entra em estúdio nenhum; mostra "Essa conta Google ainda não está vinculada a nenhum catálogo." |

## I. Fechamento

| # | O que fazer |
|---|---|
| I1 | Na Cakto: voltar os preços para **R$ 22,90/mês** e **R$ 197/ano** e cancelar qualquer assinatura de teste que tenha ficado. |
| I2 | Me avisar quais estúdios de teste apagar no admin de produção (ou apagar você mesma em **Apagar tudo dela?**). |
| I3 | Decidir o destino do projeto `lashagenda-v0` (v1) na Vercel: deixar parado ou apagar. |

O teste do **pixel** ("só dispara na página de vendas") fica para a F15, quando o pixel novo
for colocado. Até lá, nenhuma página do v2 tem pixel.

---

## Resultados

| Data | Cenários | Resultado / observação |
|---|---|---|
| 2026-11-30 | A1–A10 | ok. A10 deu ciclo de login só no app instalado **antigo do v1** (apagado do celular); no navegador, ok. Estúdio de teste em produção: `doniteste` (Mensal, compra real de R$ 5). |
| 2026-11-30 | A11 | **problema → corrigido:** no app instalado do v2, "Entre para abrir o app" mandava para `/entrar`, que abre **fora** do app (o app só enxerga `/app/<slug>/`); o login acontecia no navegador à parte e o app continuava sem sessão (ciclo). Agora o login é feito dentro do próprio app, e sair da conta no app instalado volta para essa tela. Refazer o A11 no app instalado depois de publicado. |
| 2026-11-30 | A11 (refeito), A12 | ok — login e sair dentro do app instalado, sem ciclo (correção publicada pelo PR #2); link do e-mail de acesso abre o app logado. **Bloco A concluído.** |
| 2026-11-30 | B1–B3 | ok (B3 = teste da F13: `doniteste.lashagenda.com` abriu no outro aparelho). |
| — | **B4 pendente** | Testar o QR code quando a dona estiver com outro celular físico. |
| 2026-11-30 | B5, B6, C1 | ok (almoço 12–13h todos os dias; folga 14/12). App instalado no **Android**. |
| 2026-11-30 | C2 | **problema → correção publicada, falta refazer:** "Não deu certo ativar neste aparelho" e nenhuma inscrição chegou ao servidor. Provável inscrição antiga do v1 (mesmo endereço, outra chave) guardada no Chrome do Android. Agora o app apaga a inscrição de outra chave antes de ativar e mostra "Detalhe: …" com o motivo se falhar. |
| 2026-11-30 | C2 (refeito) | **pendente — testar em outro celular.** Erro agora: `AbortError: Registration failed - push service error` (o serviço de notificações do Google recusa o registro). Não é o app: chave de produção válida, em par com a privada e igual à publicada; o **StudioMenu também falha** no mesmo aparelho (POCO X6, Chrome). Já tentado: limpar dados do site, 5G, sem DNS privado/VPN, data/hora automáticas, Chrome e Play Services atualizados, reiniciar, autostart/bateria sem restrição, cache do Play Services. Com o C2, o D1 (notificação chegar) também fica pendente para outro aparelho. |
| 2026-12-01 | D1–D6 | ok (D1 sem a parte da notificação; D6: sem botão de cancelar com menos de 24h). |
| 2026-12-01 | D7 | **problema → corrigido, refazer em produção:** a segunda aba não conseguiu agendar o horário já ocupado (certo), mas voltou para os horários **sem mensagem**. A mensagem "Esse horário não está mais disponível…" só aparecia no passo do contato; agora aparece na tela de horários. |
| 2026-12-01 | D7 (refeito), D8, D9 | ok — aviso do horário ocupado em produção (PR #4); mesma cliente com WhatsApp em outro formato; antecedência de 2h e janela de 60 dias. **Bloco D concluído** (D1 sem a notificação — pendente com o C2). |
| 2026-12-01 | E1–E8 | ok (manual com 2 serviços soma a duração; choque barrado; fora do expediente pede confirmação; remarcar atualiza o link da cliente; concluir com desconto; falta; trancar/destrancar; dia e mês). **Bloco E concluído.** |
| 2026-12-02 | F1–F5 | ok (busca por nome e WhatsApp; histórico e atendimento antigo; ficha em menos de 2 min; resumo no agendamento; retirar a autorização apaga a saúde). |
| 2026-12-02 | Ficha no agendamento | **ajuste pedido pela dona → corrigido e conferido em produção:** o cartão da ficha no agendamento dizia "Ficha técnica ainda não preenchida" quando ela preenchia só campos fora do resumo (formato do olho, retenção, observações…). Agora mostra "Ficha técnica: N itens preenchidos"; o resumo continua quando há técnica/mapping/curvatura/comprimento/efeito. |
| 2026-12-02 | F6 | ok — nada da ficha aparece no catálogo nem no link do agendamento da cliente. |
| 2026-12-02 | F7 | ok — Início e Relatórios (hoje/mês) batem com os blocos D e E. **Bloco F concluído.** |
| 2026-12-03 | Google (config.) | Configurado em produção: projeto Google Cloud **LashAgendaV2** (já existia outro "LashAgenda"), app "LashAgenda", Externo, domínio `lashagenda.com`, cliente OAuth "LashAgenda produção" (origem `www`, volta no Supabase prod), provedor Google ligado no `lashagendav2-prod`, Site URL e Redirect URLs `https://www.lashagenda.com/**`. **App ainda em "Testando"** (só entram as 2 contas cadastradas como usuárias de teste): o Google exige **política de privacidade** para publicar — falta criar `/privacidade`, pôr o endereço no Branding e clicar em **Publicar app**. |
| 2026-12-03 | H1–H3 | ok, com ajuste no H1: o `doniteste` já tinha acesso com senha (A9), então Config → Conta não mostra o botão do Google; como a conta Google tem o **mesmo e-mail**, o Supabase juntou sozinho e "Entrar com Google" em `/entrar` caiu no `doniteste` (H1+H2). H3: conta sem estúdio mostra a mensagem certa (deixou um login solto da conta 2 no Auth de produção — limpar no bloco I). O vínculo pelo botão (estúdio sem acesso) não foi testado. |
| 2026-12-03 | H4 (app instalado, Android) | ok — "Entrar com Google" na tela "Entre para abrir o app" voltou para o app já logada. |
| 2026-12-03 | G1, G2 | ok — Números: 1 pagante mensal; a receita é **estimada** pela tabela (R$ 22,90), não pelo valor cobrado (R$ 5 de teste). Avisos da Cakto: compra do A5 processada; os 2 testes de 27/11 aparecem como ignorado e rejeitado (o rejeitado é de antes de acertar o segredo). |
| 2026-12-03 | G3, G4 | ok — reembolso na Cakto: chegaram `refund` ("acesso cortado") e `subscription_canceled` (não devolve o acesso) com 1 s de diferença; Telegram avisou; catálogo em "Página em pausa". |
| 2026-12-03 | G5 | ok — app vencido: faixa de aviso, só leitura, Meu plano mostra como renovar. |
| 2026-12-03 | G6 | ok — "+ 1 mês" no admin (filtro Vencidos) devolveu o app e o catálogo. |
| 2026-12-03 | G7 | ok — desativar põe o catálogo em pausa; reativar devolve. |
| 2026-12-03 | G8 | ok — o admin abre o app dela já por dentro (suporte). **Bloco G concluído.** |
| 2026-12-03 | I1 | **em aberto:** o Anual foi para R$ 197 sem problema. O Mensal não salva os R$ 22,90: a Cakto tirou o "Pix Automático" da conta (nem produto novo oferece mais), e o produto antigo guarda o `pix_auto` → erro "Métodos de pagamento inválidos: pix_auto". A dona abriu chamado no suporte da Cakto; o Mensal segue a R$ 5,00 até lá. Se precisar recriar o produto: trocar `CAKTO_PRODUCT_MAP` e `NEXT_PUBLIC_CAKTO_CHECKOUT_MENSAL` na Vercel (Production), página de obrigado e webhook. |
| 2026-12-03 | I1 (resposta da Cakto) | O suporte confirmou: o Pix Automático está **fora do ar do lado da Cakto**; quando voltar, a opção reaparece e o Mensal salva com R$ 22,90. Nada a mudar na conta nem no app — só aguardar o aviso deles e então trocar o preço. |
| 2026-12-03 | I2 | Em produção só existe o estúdio `doniteste`, que **fica como estúdio de teste permanente** (decisão da dona). Apagado no Supabase Auth o login solto da conta Google 2 (sem estúdio). A assinatura de teste já tinha sido cancelada pelo reembolso do G3. |
| 2026-12-03 | I3 | Projeto `lashagenda-v0` (v1) **apagado** da Vercel pela dona. O `doniteste` ficou "Liberado à mão" no admin. |
| — | **Pendências em casa** | B4, C2/D1 e os dois do Google estão em `docs/atual/PENDENCIAS.md`. |
| — | **H pendente** | (1) Google no **app instalado do iPhone** (risco: o app do iPhone guarda o login separado do Safari). (2) **Vincular o Google pelo botão** em Config → Conta num estúdio **sem** acesso. A dona decidiu deixar para depois (2026-12-03). |
| 2026-12-03 | Google publicado | App **Em produção** (qualquer conta Google entra). Para publicar antes de sair da estação com acesso ao Google Cloud, o endereço `https://www.lashagenda.com/privacidade` foi colocado no Branding **antes de a página existir** (com só nome/e-mail, o Google não revisa a página). Página `/privacidade` criada em 2026-12-03 (sem pixel; a ficha aparece só como "fichas de atendimento"/"informações sensíveis"); `privacidade` entrou nos `RESERVED_SLUGS`. Contato (2026-12-03): WhatsApp do suporte + e-mail doupsdigital@gmail.com; sem razão social/CNPJ por enquanto (a dona ainda não tem). |
| 2026-12-04 | **Pendentes B4, C2/D1 e H** | **Feitos** com iPhone e POCO — ver `docs/atual/PENDENCIAS.md` (P1–P4), com 2 correções (PRs #12 e #13). **Roteiro F14 concluído**; só o I1 (preço do Mensal) aguarda a Cakto. |
| 2026-12-10 | I1 | **ok:** a Cakto devolveu o Pix Automático e a dona colocou o Mensal em **R$ 22,90** (cartão, Pix Automático e Pix). Conferido pelo agente nos dois checkouts de produção: Mensal R$ 22,90 e Anual R$ 197,00. **Roteiro F14 encerrado.** |

## Melhorias de UI/UX anotadas (fazer no fim dos testes)

Anotadas durante os testes para não travar o roteiro. Ao terminar os blocos A–G, o agente faz
todas, uma por vez, no ciclo de sempre ("pode subir pra desenv").

| # | Onde | Melhoria | Situação |
|---|---|---|---|
| M1 | Tela de login (`/entrar`) — e, por coerência, onde mais se digita senha (criar acesso em Config → Conta, nova senha) | Botão de "olhinho" no campo de senha para mostrar/esconder o que está sendo digitado | feito em 2026-12-03 (componente `PasswordInput`: login, nova senha — os 2 campos — e criar acesso em Config → Conta); testado no local e em produção pela dona (PR #7) |
| M2 | Config → Meu negócio | Tirar o item de trocar a foto (que leva para o editor do catálogo); a tela já começa pelo **Nome do estúdio** | feito em 2026-12-03 (saiu o bloco "Sua foto / Trocar no editor do catálogo"; a seção começa em "Seu nome" e logo depois "Nome do estúdio"); testado no local e em produção pela dona (PR #8) |
| M3 | Agenda → novo agendamento manual (escolher a cliente) | Não abrir a lista de clientes já expandida com todas; mostrar só o campo de busca e ir sugerindo as clientes conforme ela digita as letras (com muitas clientes, a lista inteira fica ruim) | feito em 2026-12-03 (campo vazio só mostra "Cadastrar cliente nova"; a partir da 1ª letra ou número, até 8 sugestões); testado no local e em produção pela dona (PR #9) |
| M4 | Agenda → visão de mês | Poder ver em **paisagem** (celular deitado) para enxergar melhor o mês. Hoje o app instalado está travado em retrato (`orientation: portrait` no manifest de `/app/[slug]`); precisa liberar a rotação e ajustar o layout do mês para a tela deitada | feito em 2026-12-03: manifest em `orientation: 'any'`; `OrientationLock` trava em retrato todas as telas menos Agenda → Mês (só no app instalado Android; no navegador e no iPhone quem manda é a rotação do celular); o Mês deitado no celular usa a largura toda (até 56rem). O Android pode levar até 1 dia para pegar o manifest novo — se não girar, reinstalar o app. Testado no local e em produção no app instalado pela dona (PR #10) |
