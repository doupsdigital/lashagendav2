# Mapeamento de skills do LashAgenda v2

Estudo (2026-12-04) de quais **skills** fazem sentido neste projeto, por quê, e em que ordem
criar. Base: o racional de mapeamento do curso de Engenharia de Software com IA e a
experiência real do chat que mais trabalhou no projeto (F13, F14, M1–M4, P1–P4, U1).

## 1. O que é uma skill (resumo)

Uma pasta com um arquivo `SKILL.md`:

```markdown
---
name: nome-da-skill
description: Quando usar. É a ÚNICA parte que o agente vê de cara.
---

Instruções detalhadas, passo a passo, exemplos. Pode ter scripts na mesma pasta.
```

O agente começa o chat vendo **só o nome e a descrição** de cada skill. Quando a tarefa
combina com a descrição, ele carrega o resto. Por isso:

- **descrição vaga = skill que nunca é usada**;
- o corpo pode ser longo e detalhado sem pesar nos chats em que ela não é necessária.

## 2. Onde guardar cada tipo de conhecimento

| Lugar | Quando o agente lê | Viaja entre estações? | Serve para |
|---|---|---|---|
| `CLAUDE.md` / `PLAYBOOK_IA.md` | **Sempre**, em todo chat | Sim (Git) | Regras que valem em qualquer tarefa (Git, segurança, linguagem) |
| `docs/atual/*` | Quando o CLAUDE.md manda ou a tarefa pede | Sim (Git) | Estado do projeto, decisões, listas |
| Memória do agente | Sempre, mas **só na máquina onde foi salva** | **Não** | Preferências pessoais da estação |
| Skill em `.claude/skills/` | **Só quando a tarefa combina** | Sim (Git) | Procedimentos repetidos, com passos e armadilhas |

**Regra prática:** se vale *sempre*, vai para o CLAUDE.md/playbook. Se é um *procedimento*
que aparece em certos momentos, vira skill. Se é *estado* do projeto, vai para `docs/atual/`.

### Achado importante

Regras combinadas no chat principal ficaram **só na memória daquela estação** (ex.: "ok no
teste local já autoriza subir para a `desenv` e entregar o PR", "tarefa manual: um passo por
mensagem"). Os outros chats não sabem delas. Isso explica boa parte dos "prompts para o outro
chat entender". Correção: levar essas regras para o playbook (valem sempre) e os
procedimentos para skills (viajam pelo Git).

## 3. Racional do mapeamento (do curso)

| Categoria | Pergunta | No LashAgenda |
|---|---|---|
| Backend / Frontend / Full stack / Mobile | Que tipo de projeto é? | Full stack web (Next.js + Supabase) com PWA instalado no celular |
| Habilidades amplas / conceituais | Que competência falta ao agente? | Design de interface (fase de UI e F15) |
| Guidelines | Há regras de qualidade a seguir? | Diretrizes de UI/acessibilidade; regra de saúde e pixel |
| Linguagem | TypeScript específico? | Pouco ganho: o `tsc` já pega erro de tipo |
| Framework | Next.js / React | Útil, **mas** o projeto usa Next.js 16 ("não é o Next que você conhece"). Skill genérica pode estar desatualizada |
| Ferramentas | Git, GitHub, deploy, banco | Push com token, PR por link, consultas em produção: muito procedimento repetido |

Conclusão: o maior ganho está nas **skills do próprio projeto** (procedimentos e armadilhas
que só existem aqui). As de fora ajudam na parte visual.

## 4. Lições do chat principal que entram nas skills

**O que funcionou (manter):**
- Português simples, sem jargão; uma etapa por vez.
- Tarefa manual (Cakto, Supabase, Vercel, Google): um passo por mensagem, esperando o ok.
- Conferir que o push chegou (comparar o commit local com o do GitHub).
- Rodar `tsc`, integridade e `npm test` antes de todo commit.
- Fluxo da UI: link local → ok → `desenv` + PR no mesmo passo → merge dela → marcar feito.

**O que deu errado (evitar):**
- Chutar o número do PR (#11 em vez de #12) e anotar errado no documento.
- Comando travado esperando entrada (`cat > arquivo` sem `< /dev/null`).
- Script de produção usando `supabase-js` fora do projeto (não carrega); o certo é `fetch` na API REST.
- Supor decisão de produto sem perguntar ("Mensal só no cartão" estava errado → virou a U1).
- Token do GitHub vencido (erro 401) sem um aviso claro do que fazer.
- Primeira hipótese do bug do iPhone (P3) testada sem checar a causa real.

## 5. Skills propostas (do projeto)

Em ordem de prioridade. A descrição sugerida é o rascunho do frontmatter.

### S1. `passar-bastao` — troca de estação ou de chat

- **Descrição sugerida:** "Use quando a usuária disser que vai trocar de estação, continuar em
  outro chat, ir para casa, ou pedir um prompt/resumo para outro chat. Também ao chegar numa
  estação nova ('fiz git pull', 'onde estamos')."
- **Por que skill:** procedimento com duas pontas (sair e chegar) que acontece várias vezes
  por semana. Hoje é feito à mão, com prompts.
- **Conteúdo:**
  - *Ao sair:* atualizar `ESTADO_ATUAL.md` (fase, próxima etapa, pendências abertas como a
    I1) e subir os documentos.
  - *Ao chegar:* `git pull`, ler os documentos na ordem do CLAUDE.md, conferir o servidor
    local e o `.env`, e responder "onde estamos / o que falta / de onde continuar".
- **Evita:** prompts de passagem, regras esquecidas entre estações.

### S2. `subir-e-pr` — push para a `desenv` e PR para a `main`

- **Descrição sugerida:** "Use para subir mudanças para a branch desenv e preparar o PR
  desenv → main do LashAgenda (push com token, conferência, link, título e descrição)."
- **Por que skill:** é o passo mais repetido do projeto e tem armadilhas próprias desta
  configuração.
- **Conteúdo:**
  - checagens antes (`tsc`, integridade, testes);
  - modelo da mensagem de commit;
  - comando de push que esconde o token;
  - conferência do commit local contra o do GitHub;
  - o token não cria PR (403), então entregar o link de comparação;
  - modelo do título e da descrição do PR;
  - o que fazer se der 401 (token vencido);
  - **nunca anotar número de PR sem ela confirmar**;
  - nunca push/merge na `main`.
- **Evita:** número de PR chutado, token exposto, push esquecido de conferir.

### S3. `melhoria-ui` — ciclo de uma melhoria U-n

- **Descrição sugerida:** "Use quando a usuária pedir uma mudança de interface, texto, cor,
  layout ou fluxo do app LashAgenda na fase de melhorias de UI (itens U1, U2…)."
- **Por que skill:** é o fluxo da fase atual inteira. Junta a S2 e as skills de design de
  fora (seção 6).
- **Conteúdo:**
  1. Anotar em `MELHORIAS-UI.md`.
  2. **Perguntar** quando houver decisão de produto escondida.
  3. Implementar seguindo as diretrizes de design.
  4. Rodar as checagens e passar o link local.
  5. No ok: S2.
  6. Depois do merge: marcar como feito com o número do PR.
- **Evita:** supor decisão de produto, pular o registro.

### S4. `consulta-producao` — ler dados de produção sem alterar

- **Descrição sugerida:** "Use para consultar dados do banco de produção do LashAgenda
  (estúdios, usuários, eventos da Cakto) somente leitura."
- **Por que skill:** pouco frequente, mas cheio de detalhes desta máquina e com risco alto.
- **Conteúdo:**
  - script modelo com `fetch` REST, rodando com `node --env-file=.env.prod`, `timeout 60` e `< /dev/null`;
  - `curl --ssl-no-revoke`;
  - **nunca** gravar ou apagar sem pedido explícito;
  - nunca imprimir chaves;
  - `doniteste` é o estúdio de teste permanente.
- **Evita:** comando travado, biblioteca que não carrega, alteração acidental em produção.

### S5. `checar-regra-saude` — anúncio, landing e pixel

- **Descrição sugerida:** "Use antes de criar ou alterar anúncio, landing page, página com
  pixel da Meta, evento de pixel, URL pública ou nome/descrição de produto na Cakto."
- **Por que skill:** regra crítica (a Meta já restringiu o pixel do v1) que entra em jogo
  justamente na F15.
- **Conteúdo:**
  - a lista de termos proibidos;
  - um script que procura esses termos nas páginas públicas;
  - o que fazer se achar.
- **Evita:** repetir a restrição do pixel do v1.

### O que **não** vira skill

- "Um passo por mensagem", "linguagem simples", "ok local = sobe e PR": valem **sempre**.
  Vão para o `PLAYBOOK_IA.md`, assim todos os chats seguem.
- Detalhes do PWA/iPhone (P3): é conhecimento do código. Fica como comentário no próprio
  código (já está) e no `ESTADO_ATUAL.md`.

## 6. Skills de fora

| Skill | De onde | Uso aqui | Situação |
|---|---|---|---|
| `frontend-design` | anthropics/skills | Dar personalidade visual: tipografia, cor, composição. Fase de UI e F15 (landing) | Candidata forte |
| `web-design-guidelines` | vercel-labs/agent-skills | Revisar telas contra diretrizes de UI e acessibilidade | Candidata forte |
| `vercel-react-best-practices` | vercel-labs/agent-skills | Performance React/Next | **Avaliar antes**: pode conflitar com o Next.js 16 |

Cuidados:
- Skill de fora é instrução (às vezes código) de terceiros. Ler o conteúdo antes de instalar
  e só instalar com ok da usuária, como as dependências npm.
- Em conflito, vence sempre o projeto: o CLAUDE.md, as decisões de produto, a paleta e as
  fontes atuais (até a F15 decidir outra).

## 7. Ordem de criação e como testar

1. Levar as regras "de sempre" das memórias para o playbook.
2. Instalar `frontend-design` e `web-design-guidelines` e usar nas próximas U-n (teste da
   capacidade delas).
3. Criar S3 (`melhoria-ui`) e S2 (`subir-e-pr`), que são usadas a cada melhoria.
4. Criar S1 (`passar-bastao`).
5. Criar S4 e S5 (S5 antes da F15).

**Teste de cada skill:** abrir um **chat novo**, pedir a tarefa com palavras normais (sem dizer
o nome da skill) e ver se o agente a usa sozinho. Se não usar, o problema é a descrição.

## 8. Situação

| Item | Situação |
|---|---|
| Mapeamento | feito (2026-12-04) |
| Regras de sempre no playbook | a fazer |
| `frontend-design` | testada e removida (2026-12-04): ver seção 9 |
| `web-design-guidelines` | testada e removida (2026-12-04): ver seção 9 |
| S1 `passar-bastao` | a fazer |
| S2 `subir-e-pr` | a fazer |
| S3 `melhoria-ui` | a fazer |
| S4 `consulta-producao` | a fazer |
| S5 `checar-regra-saude` | a fazer |

## 9. Resultado do teste das skills de design (2026-12-04)

Teste feito na tela de Início do app.

- **web-design-guidelines:** achou itens de acessibilidade (leitor de tela, teclado, zoom,
  movimento). A dona decidiu não aplicar acessibilidade neste projeto, e o zoom continua
  bloqueado de propósito (iPhone). A regra de maiúscula em cada palavra é do inglês e não
  serve para o português.
- **frontend-design:** propôs um novo arranjo (U3), com o dia como destaque único. A dona
  viu no local e não gostou; o código foi desfeito. A skill é feita para criar uma
  identidade nova e ousada, e o pedido era deixar bonito o que já existe.
- **Decisão:** as duas foram removidas. A dona quer uma skill que crie e melhore o que já
  existe no projeto, mantendo o estilo e deixando bonito; vai procurar uma nesse sentido.
  Enquanto isso, as melhorias de UI seguem pedidas direto ao agente, lapidando juntas.
- **Aprendizado:** antes de instalar uma skill, conferir se o objetivo dela é o mesmo do
  pedido (criar do zero x refinar o que existe). A descrição já dava a pista: "distinctive",
  "aesthetic risk".
