# Plan 005: Baseline de testes executável + README corrigido

> **Instruções ao executor**: Siga este plano passo a passo. Execute cada
> comando de verificação e confirme o resultado esperado antes de avançar.
> Se qualquer condição da seção "STOP conditions" ocorrer, PARE e reporte —
> não improvise. Ao concluir, atualize a linha de status deste plano em
> `plans/README.md` — a menos que um revisor tenha te chamado e informado que
> ele próprio mantém o índice.
>
> **Drift check (execute primeiro)**: Como este repositório não usa git,
> compare manualmente os excerpts de "Current state" abaixo contra o código
> vivo em cada arquivo antes de prosseguir. Se algum trecho divergir, trate
> como condição de STOP.

## Status

- **Priority**: P1
- **Effort**: S
- **Risk**: LOW
- **Depends on**: none
- **Category**: tests, docs, dx
- **Planned at**: (sem git) 2026-06-28
- **Issue**: —

## Por que isto importa

O repositório não tem `npm test`, então não existe forma automatizada de verificar regressões após mudanças. Já existe um teste assert-based funcional (`llm.test.ts`) que cobre o roteamento de provedor de LLM, mas ele só roda manualmente via `npx tsx llm.test.ts` — o que ninguém faz por reflexo. Além disso, o README instrui incorretamente o desenvolvedor a criar `.env.local`, enquanto o backend carrega apenas `.env` via `dotenv.config()` (server.ts:14). O suporte a múltiplos provedores de LLM documentado em `.env.example` está completamente ausente do README. Este plano corrige os dois problemas, dando ao projeto um baseline de verificação executável em um comando e documentação de setup fidedigna.

## Current state

### Arquivos relevantes

- `package.json` — scripts do projeto; NÃO há script `test` hoje (linhas 6–11)
- `llm.test.ts` — teste assert-based existente na raiz; cobre `resolveLLM()`
- `README.md` — documentação de setup; contém instrução errada sobre `.env.local`
- `server.ts` — ponto de entrada do backend; carrega dotenv na linha 14
- `.env.example` — arquivo de referência de variáveis de ambiente

### Excerpt de `package.json` (linhas 6–11) — confirme antes de editar

```json
  "scripts": {
    "dev": "tsx server.ts",
    "build": "vite build && esbuild server.ts --bundle --platform=node --format=cjs --packages=external --sourcemap --outfile=dist/server.cjs",
    "start": "node dist/server.cjs",
    "lint": "tsc --noEmit"
  },
```

### Excerpt de `README.md` (linhas 15–18) — trecho a ser corrigido

```markdown
1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`
```

### Excerpt de `server.ts` (linha 14) — confirme o arquivo de env carregado

```typescript
dotenv.config();
```

`dotenv.config()` sem argumento lê `.env` (não `.env.local`).

### Excerpt de `.env.example` — variáveis de múltiplos provedores

```
GEMINI_API_KEY="MY_GEMINI_API_KEY"
# LLM_PROVIDER="openrouter"
# LLM_API_KEY="MY_PROVIDER_KEY"
# LLM_MODEL="openai/gpt-4o-mini"
# LLM_BASE_URL=""
# LLM_NO_JSON_FORMAT="1"
```

### Excerpt de `llm.test.ts` (linhas 1–35) — padrão de teste do repositório

```typescript
import assert from "node:assert";
import { resolveLLM } from "./llm";

assert.deepStrictEqual(resolveLLM({} as any), { kind: "gemini", model: "gemini-3.5-flash" });
// ... demais assertions ...
console.log("OK: roteamento de provedor de LLM");
```

O padrão do repositório é: `node:assert` + `tsx`, sem framework de teste. Novos testes criados pelos planos 001, 002 e 004 devem seguir este padrão.

## Comandos necessários

| Propósito      | Comando                  | Resultado esperado           |
|----------------|--------------------------|------------------------------|
| Rodar testes   | `npm test`               | exit 0, cada arquivo imprime linha `OK: ...` |
| Typecheck      | `npm run lint`           | exit 0, sem erros TypeScript |
| Dev server     | `npm run dev`            | servidor inicia na porta 3001 |

> **Nota Windows/PowerShell**: `tsx` é invocado via `npx tsx` dentro do script
> npm — funciona corretamente no PowerShell sem nenhuma configuração adicional.

## Suggested executor toolkit

- Skill `test-driven-development`: ao adicionar novos `*.test.ts` no futuro,
  siga o ciclo RED → GREEN → REFACTOR descrito nela. O padrão `node:assert` +
  `tsx` já satisfaz o "prefer real implementations over mocks" da skill — não
  há mocks aqui, apenas chamadas reais a `resolveLLM()`.

## Escopo

**Em escopo** (únicos arquivos a modificar):
- `package.json` — adicionar script `test`
- `README.md` — corrigir setup e documentar provedores

**Fora de escopo** (NÃO toque, mesmo que pareça relacionado):
- `llm.test.ts` — já funciona; este plano apenas o invoca via npm
- `server.ts` — apenas lido como evidência; não alterar
- `.env.example` — apenas lido como referência; não alterar
- `llm.ts` — fora do escopo deste plano
- Qualquer arquivo `*.test.ts` criado pelos planos 001, 002 e 004 — eles são
  adicionados ao script `test` conforme surgem (ver seção Manutenção)
- Adicionar um framework de teste (jest/vitest) — fora de escopo, ponytail
- Configurar CI — não há CI neste repositório

## Git workflow

Repositório sem git. Não é necessário criar branch nem commit. Ao concluir,
atualize a coluna Status na tabela de `plans/README.md`.

## Steps

### Step 1: Confirmar estado atual de `package.json`

Abra `package.json` e confirme que a chave `"scripts"` contém exatamente os
quatro scripts (`dev`, `build`, `start`, `lint`) e que NÃO existe chave `"test"`.

**Verificar**: Abrir o arquivo e localizar a seção `"scripts"`. Resultado
esperado: quatro entradas, sem `"test"`.

### Step 2: Adicionar script `test` ao `package.json`

Edite `package.json` para inserir o script `"test"` imediatamente antes de
`"lint"`. O valor do script deve invocar os arquivos de teste conhecidos
explicitamente via `tsx`:

```json
"test": "npx tsx llm.test.ts",
```

> **Limitação documentada (Windows)**: `tsx` não possui glob runner nativo. Em
> vez de `tsx **/*.test.ts` (que não funciona de forma confiável no PowerShell
> sem um shell POSIX), listar os arquivos explicitamente garante
> comportamento determinístico em qualquer ambiente. Ao adicionar um novo
> `*.test.ts`, acrescente-o manualmente ao valor do script `test` (ver seção
> Manutenção).

Resultado esperado após a edição — seção `"scripts"` completa:

```json
"scripts": {
  "dev": "tsx server.ts",
  "build": "vite build && esbuild server.ts --bundle --platform=node --format=cjs --packages=external --sourcemap --outfile=dist/server.cjs",
  "start": "node dist/server.cjs",
  "test": "npx tsx llm.test.ts",
  "lint": "tsc --noEmit"
},
```

**Verificar**: `npm test`
Resultado esperado: saída contém `OK: roteamento de provedor de LLM`, exit 0.

### Step 3: Confirmar estado atual do `README.md`

Abra `README.md` e confirme que a linha 17 contém a instrução incorreta
`Set the \`GEMINI_API_KEY\` in [.env.local](.env.local)`.

**Verificar**: Abrir o arquivo e confirmar a presença da string `.env.local`.
Resultado esperado: string encontrada.

### Step 4: Reescrever a seção "Run Locally" do `README.md`

Substitua o bloco "Run Locally" inteiro (a partir de `## Run Locally` até o
final do arquivo) pelo conteúdo abaixo. Preserve o cabeçalho `<div>` com a
imagem e o título acima dessa seção — não os remova.

```markdown
## Run Locally

**Pré-requisitos:** Node.js

1. Instale as dependências:
   ```
   npm install
   ```

2. Configure o arquivo de variáveis de ambiente copiando o exemplo:
   ```
   cp .env.example .env
   ```
   Em seguida, edite `.env` e preencha `GEMINI_API_KEY` com sua chave do
   Google AI Studio. O backend carrega `.env` (não `.env.local`) via
   `dotenv.config()` em `server.ts`.

3. (Opcional) Selecione um provedor de LLM diferente do padrão (Gemini):

   | Variável        | Descrição                                                  |
   |-----------------|------------------------------------------------------------|
   | `LLM_PROVIDER`  | Provedor: `gemini` (padrão) \| `anthropic` \| `openai` \| `openrouter` \| `nvidia` \| `groq` \| `deepseek` \| `together` \| `mistral` \| `xai` |
   | `LLM_API_KEY`   | Chave do provedor escolhido                                |
   | `LLM_MODEL`     | Modelo (opcional; cada provedor tem um default)            |
   | `LLM_BASE_URL`  | URL base (somente para provedores OpenAI-compatíveis não listados) |
   | `LLM_NO_JSON_FORMAT` | Defina como `1` se o provedor rejeitar `response_format: json_object` |

   Consulte `.env.example` para exemplos de cada variável.

4. Inicie o servidor de desenvolvimento:
   ```
   npm run dev
   ```

## Scripts disponíveis

| Comando         | Descrição                                      |
|-----------------|------------------------------------------------|
| `npm run dev`   | Inicia o servidor de desenvolvimento (porta 3001) |
| `npm run build` | Gera bundle de produção em `dist/`             |
| `npm start`     | Inicia o servidor a partir do bundle compilado |
| `npm test`      | Roda os testes assert-based (tsx)              |
| `npm run lint`  | Verifica tipos TypeScript sem emitir arquivos  |
```

**Verificar**: Abrir `README.md` e confirmar que:
1. A string `.env.local` não aparece mais no documento.
2. A seção "Run Locally" menciona `.env` (sem `.local`).
3. A tabela de variáveis de LLM está presente.
4. A seção "Scripts disponíveis" menciona `npm test` e `npm run lint`.

### Step 5: Executar verificação final

Execute os dois comandos de verificação em sequência:

```
npm test
npm run lint
```

**Verificar**:
- `npm test`: exit 0; saída contém `OK: roteamento de provedor de LLM`.
- `npm run lint`: exit 0; sem mensagens de erro TypeScript.

## Plano de testes

Este plano não cria novos testes de aplicação — ele apenas liga o teste
existente ao script npm. O arquivo `llm.test.ts` já cobre:

- Default para gemini sem variáveis de ambiente
- Roteamento para openrouter (OpenAI-compatível) com chave
- Roteamento para anthropic nativo
- Roteamento para provedor custom via `LLM_BASE_URL`
- Erro claro para `LLM_API_KEY` ausente
- Erro claro para provedor desconhecido sem `LLM_BASE_URL`

**Padrão estrutural**: novos testes devem seguir `llm.test.ts` como modelo —
`import assert from "node:assert"` + chamadas diretas + `console.log("OK: ...")`.

**Verificação**: `npm test` → exit 0, linha `OK:` impressa por cada arquivo.

## Done criteria

Machine-checkable. TODOS devem ser verdadeiros:

- [ ] `npm test` exits 0 e imprime `OK: roteamento de provedor de LLM`
- [ ] `npm run lint` exits 0, sem erros TypeScript
- [ ] `README.md` não contém mais a string `.env.local`
- [ ] `README.md` contém a string `LLM_PROVIDER` (tabela de provedores presente)
- [ ] `README.md` contém a string `npm test` (seção de scripts presente)
- [ ] Apenas `package.json` e `README.md` foram modificados
- [ ] `plans/README.md` tem a linha deste plano atualizada para `DONE`

## STOP conditions

Pare e reporte (não improvise) se:

- O conteúdo de `package.json:6-11` não corresponde ao excerpt em "Current state"
  (o arquivo foi editado por outro plano desde que este foi escrito).
- `npm test` falha com erro de importação ou erro de TypeScript em `llm.test.ts`
  (indica que `llm.ts` mudou de forma incompatível — não corrija `llm.ts` aqui,
  pois está fora de escopo).
- `npm test` retorna exit 0 mas sem imprimir a linha `OK: ...` (teste silencioso
  pode mascarar falha).
- `npm run lint` retorna erros em arquivos além de `package.json` ou `README.md`.
- O arquivo `.env.example` não existe na raiz (a seção de documentação do
  README referencia este arquivo).

## Manutenção

### Adicionando novos arquivos de teste

Os planos 001, 002 e 004 criarão arquivos `*.test.ts` adicionais. Ao executar
cada um desses planos, o executor deve também acrescentar o novo arquivo ao
valor do script `test` em `package.json`. Exemplo: após o plano 001 criar
`src/quiz.test.ts`, o script ficará:

```json
"test": "npx tsx llm.test.ts && npx tsx src/quiz.test.ts",
```

Esta dependência é leve e intencional: cada plano que cria um teste também
atualiza o runner.

> **Alternativa futura**: se o número de arquivos de teste crescer (>5),
> considere criar um `run-tests.ts` na raiz que importa e executa todos os
> `*.test.ts` via glob com `import.meta.glob` ou uma lista explícita. Isso
> mantém o padrão tsx+assert sem adicionar framework.

### O que um revisor deve checar no PR

1. O valor do script `test` invoca os arquivos corretos na ordem esperada.
2. A documentação de provedores no README está coerente com `.env.example` —
   se novos provedores forem adicionados a `llm.ts`, o README deve ser
   atualizado também.
3. O README não menciona `.env.local` em nenhum contexto.
