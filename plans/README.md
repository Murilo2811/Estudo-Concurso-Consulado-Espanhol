# Planos de Implementação

Gerados pela skill `improve` em 2026-06-28 (repositório **sem git** — sem SHA;
o "Planned at" de cada plano usa a data, e o drift check é por comparação de
excerpts). Cada plano foi escrito por um subagente com a skill de domínio
correspondente e revisado/consolidado aqui.

Execute na ordem abaixo, respeitando as dependências. Cada executor: leia o
plano por completo antes de começar, honre as condições de STOP, e atualize a
sua linha de status.

> **Pré-requisito recomendado para EXECUTAR**: este projeto não é versionado.
> Antes de implementar qualquer plano, rode `git init` e faça um commit inicial
> para ter ponto de rollback. Sem isso, não há como reverter com segurança.

## Ordem de execução & status

Executados em 2026-06-28 na branch `advisor/execucao-planos` (base `efc629b`),
um commit atômico por plano, cada um revisado (lint + testes + escopo do diff).

| Plano | Título | Prioridade | Esforço | Depende de | Status | Commit |
|-------|--------|------------|---------|------------|--------|--------|
| 001 | Corrige placar do quiz (dupla contagem + shuffle viciado) | P1 | S | — | DONE | `dcc2ede` |
| 003 | Remove código morto `Dashboard.tsx` | P2 | S | — | DONE | `00c953c` |
| 004 | Valida entrada dos endpoints (fronteira de confiança) | P1 | S | — | DONE | `879c963` |
| 002 | Surfaça falhas de IA (degradação visível + verificar model id) | P1 | M | 004 (ordem) | DONE | `81b5700` |
| 005 | Baseline de testes (`npm test`) + corrige README | P2 | S | 001, 002, 004 | DONE | `752916b` |

Valores de status: TODO | IN PROGRESS | DONE | BLOCKED (com motivo) | REJECTED (com justificativa).

### Follow-up deixado em aberto (consciente)

- **Default de modelo Gemini `gemini-3.5-flash`** (`llm.ts`): o plano 002 só ADICIONOU
  um comentário de alerta + nota no `.env.example` (verificar/usar `LLM_MODEL`), sem trocar
  o default — estava fora do escopo. Se esse id for inválido, a IA cai sempre em fallback
  (agora visível graças ao 002). Decisão recomendada: trocar o default para um id validado
  (ex.: `gemini-2.0-flash`) ou exigir `LLM_MODEL` explícito.

## Notas de dependência

- **002 e 004 editam ambos `server.ts`.** Não execute em paralelo — rode **004 antes de 002**
  (validação de entrada é menor e independente; 002 adiciona sinal de degradação por cima).
  Se forem executados fora de ordem, refaça o drift check.
- **005 deve vir por último**: o script `npm test` precisa incluir os arquivos `*.test.ts`
  criados por 001 (`src/lib/shuffle.test.ts`), 002 (`fallback.test.ts`) e 004
  (`validation.test.ts`). Se 005 rodar antes, o script ficará incompleto e precisará
  ser atualizado quando os outros landarem.
- **001 e 003** são totalmente independentes (frontend / deleção) — podem ir a qualquer momento.

## Cobertura dos achados (auditoria de 2026-06-28)

| Achado da auditoria | Plano |
|---|---|
| #1 placar do quiz conta a última questão 2× | 001 |
| #7 embaralhamento viciado `sort(() => 0.5 - random())` | 001 |
| #2 falhas de IA silenciosas (fallback como `success`) | 002 |
| #3 model id `gemini-3.5-flash` possivelmente inválido | 002 |
| #4 código morto `src/components/Dashboard.tsx` | 003 |
| #5 sem validação de corpo nos endpoints | 004 |
| #6 sem baseline de teste + README desatualizado | 005 |

## Achados considerados e rejeitados

- **`.env` exposto**: já coberto pelo `.gitignore` (`.env*` + `!.env.example`). Nenhuma ação
  além de rotacionar a chave se ela já tiver sido compartilhada. Não vira plano.
- **`error.message` vazado ao cliente**: real, mas impacto desprezível para app local
  single-user. Tratado como observação secundária dentro do plano 004, não como plano próprio.

## Observação sobre execução

A skill `/improve` é advisory: estes planos NÃO foram implementados. Para implementar com
segurança, primeiro versione o projeto (`git init`), depois execute cada plano — manualmente
ou despachando um executor por plano (cada plano nomeia, em "Suggested executor toolkit", a
skill de domínio recomendada).
