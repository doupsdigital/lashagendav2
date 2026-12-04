# Pendências de teste (fazer em casa) — **todas feitas em 2026-12-04**

Testes da F14 que ficaram para depois porque precisam de **outro celular** ou de um **iPhone**.
O resto do roteiro (`docs/testes/ROTEIRO_TESTES_F14.md`) já passou em produção.

Os testes usam o estúdio **`doniteste`**, o estúdio de teste permanente em produção. Ele não deve ser apagado.

**Como usar:** num chat novo, peça ao agente para ler `CLAUDE.md`, depois
`docs/atual/CONTINUAR_EM_OUTRA_ESTACAO.md` e depois este arquivo, e para te guiar **um passo por
vez**. Quando um item passar, marque como feito aqui e no roteiro (tabela "Resultados").

| # | O que testar | Precisa de | Como | O que deve acontecer | Situação |
|---|---|---|---|---|---|
| P1 | **B4: QR code do catálogo** | um segundo celular | No app, em **Config → Meu link**, abra o **QR code** e aponte a câmera do outro celular para ele. | Abre o catálogo do estúdio. | **ok em 2026-12-04** (QR no POCO, lido pela câmera do iPhone) |
| P2 | **C2/D1: notificação de agendamento** | um celular onde as notificações funcionem | No app instalado, ative as notificações e envie o teste. Depois, com o agendamento automático ligado, agende um serviço pelo `seunome.lashagenda.com` em outro aparelho (D1). | Chega a notificação de teste e a do agendamento novo. | **ok em 2026-12-04 no iPhone** (app instalado): chegaram o teste e o aviso de um agendamento feito como cliente pelo POCO. O POCO segue com o erro do próprio aparelho: No POCO X6 da dona dá erro `AbortError: Registration failed - push service error`, inclusive em outros sites (StudioMenu). É problema do aparelho, não do app. As chaves de produção foram conferidas. |
| P3 | **Google no iPhone** | um iPhone | Instale o app pelo Safari (Compartilhar → Adicionar à Tela de Início). Na tela "Entre para abrir o app", toque em **Entrar com Google**. | Volta para o app já logada. Risco: o iPhone guarda o login do app separado do Safari. Se cair no Safari, o agente investiga, como no A11. | **ok em 2026-12-04, depois da correção (PR #12):** instalado de dentro do app (`/app/doniteste/inicio`, mesmo depois de recarregar), o ícone abria a **página de vendas** (início em `/`). Correção: a página de vendas aberta como app instalado leva para `/entrar`, que leva ao app quando já há login; o retorno do Google e a nova senha passam a carregar o app do zero. Reinstalado: abriu o app já logado. |
| P4 | **Vincular o Google pelo botão** | uma conta Google sem estúdio | Num estúdio **sem** acesso criado (por exemplo, uma prévia nova comprada), vá em Config → Conta → **Usar minha conta Google**. | Volta para Config com "Conta Google vinculada com sucesso!". Depois disso, "Entrar com Google" em `/entrar` abre esse estúdio. | **ok em 2026-12-04, depois da correção (PR #13):** o Google mostrou a escolha de conta e vinculou a donidevrs ao `testegoogle` ("Conta Google vinculada com sucesso!"). Histórico: estúdio `testegoogle` (comprado a R$ 5 com donidevrs). A 1ª tentativa entrou com a doni.ddrs (já é o acesso do `doniteste`) e o app barrou certo. A 2ª tentativa reaproveitou a mesma conta: o navegador guardava o login Google anterior e o Google não perguntava a conta. Correção: esquecer o login Google guardado antes de ir ao Google e sempre mostrar a escolha de conta. Depois do teste: reembolsado na Cakto e `testegoogle` excluído no admin (o login da donidevrs saiu junto). |
