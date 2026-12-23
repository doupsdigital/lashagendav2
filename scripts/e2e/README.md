# Bateria end-to-end (sem navegador)

Testa o produto inteiro pelas mesmas rotas que as telas usam: compra na Cakto (simulada),
login, configuração, agendamento pela cliente, agenda da profissional, clientes, Pro (ficha,
relatórios, sinal, fidelidade), segurança, acesso vencido, rotinas diárias e todas as páginas.
Também testa concorrência (30 clientes no mesmo horário) e volume (~400 agendamentos).

Relatório da primeira rodada: `docs/testes/RELATORIO_TESTES_E2E_2026-12-18.md`.

## Segurança (importante)

- Roda **só** contra um servidor **local** e o Supabase de **desenvolvimento**. O `lib.mjs`
  aborta se a URL do Supabase for a de produção (compara com `.env.prod`) ou se o servidor não
  for `localhost`.
- Nunca imprime segredos (edit_token, senhas, chaves).
- Use um servidor **separado** para o teste, com Telegram, e-mail e push **desligados** (chaves
  vazias), senão chegam avisos de verdade:

```bash
# 1. build de produção
npm run build
# 2. servidor de teste na porta 3002 (variáveis do dev, efeitos desligados)
set -a; . ./.env.local; . ./.env.development.local; set +a
export TELEGRAM_BOT_TOKEN= RESEND_API_KEY= VAPID_PRIVATE_KEY=
export CAKTO_PRODUCT_MAP="$CAKTO_PRODUCT_MAP,e2e-pro:pro_mensal"   # produto Pro de teste
export CRON_SECRET=<uma senha qualquer só para o teste>
npx next start -p 3002
```

## Rodar

Em outro terminal:

```bash
set -a; . ./.env.local; . ./.env.development.local; set +a
export E2E_CRON_SECRET=<a mesma senha do CRON_SECRET acima>   # opcional: testa as rotinas diárias
npm run test:e2e              # tudo (~3 min)
node scripts/e2e/run-all.mjs 04 05   # só algumas suítes
```

Resultado: resumo no terminal e detalhes em `scripts/e2e/out/resultados.json` (fora do Git).

| Suíte | O que testa |
|---|---|
| 01-aquisicao | prévia, avisos da Cakto (compra, renovação, cancelamento, recusa, reembolso, chargeback, repetidos), admin |
| 02-acesso | link mágico, link curto, cookie, criar acesso com senha, entrar, esqueci a senha, sair, admin |
| 03-config | Meu negócio, horários, bloqueios, regras, pausar agenda, trocar link, editor do catálogo, primeiros passos |
| 04-agendamento-cliente | horários livres conferidos com conta independente, agendar, entradas inválidas, cancelar, .ics |
| 05-agenda-profissional | manual, aprovar/recusar, concluir, falta, desfazer, remarcar, registro antigo |
| 06-concorrencia-volume | corridas por horário, mesmo WhatsApp, aprovações paralelas; cria o **estúdio cheio** |
| 07-clientes | cadastro, busca, editar, duplicado, excluir |
| 08-pro | bloqueio sem Pro, compra/cancelamento/reembolso do Pro, ficha, relatórios x banco, sinal, fidelidade |
| 09-seguranca | ids de outro estúdio, campos extras, HTML escapado, cookies, saúde fora do app, pixel |
| 10-vencido-rotinas | folga de 3 dias, bloqueio de escrita, liberação manual, prévia vencida, crons |
| 11-paginas | todas as páginas com e sem login, upload de imagem |
| 12-teste-gratis | teste grátis de 7 dias: começar, limites, acabar, assinar durante e depois (precisa de `TESTE_GRATIS_ATIVO`) |
| 13-lembretes-teste | lembretes por e-mail do teste grátis: dia 2, dia 5 e último dia, sem repetir, para quem não assinou |
| 14-limpeza-teste | aviso e exclusão dos testes não assinados: fotos, login, e as travas (quem pagou, foto de outra pessoa) |
| 15-para-voce | cartão "Para você" do Início: quem vê e com qual produto |

## Limpar e olhar

```bash
node scripts/e2e/cleanup.mjs            # mostra o que seria apagado
node scripts/e2e/cleanup.mjs --apply    # apaga tudo do teste, menos o "estúdio cheio"
node scripts/e2e/cleanup.mjs --apply --all   # apaga também o estúdio cheio
node scripts/e2e/abrir-estudio-cheio.mjs     # abre o estúdio cheio já logado (servidor local 3001)
```

A limpeza só apaga estúdios do manifesto (`out/manifest.json`) ou com nome começando por
"E2E", e aborta se aparecer qualquer outro.
