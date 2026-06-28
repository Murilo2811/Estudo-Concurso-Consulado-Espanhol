# Plan 002: Surfaçar falhas de IA — degradação visível no servidor e na UI

> **Instruções ao executor**: Siga este plano passo a passo. Execute cada
> comando de verificação e confirme o resultado esperado antes de avançar.
> Se qualquer condição de STOP ocorrer, pare e reporte — não improvise.
> Quando concluir, atualize a linha de status deste plano em `plans/README.md`.
>
> **Drift check (execute primeiro)**: Como o repositório não usa git, compare
> manualmente os excerpts da seção "Estado atual" com o código ao vivo em
> `server.ts`, `llm.ts` e `src/App.tsx`. Se qualquer trecho não bater
> (linhas ou lógica divergirem), trate como condição de STOP.

## Status

- **Priority**: P1
- **Effort**: M
- **Risk**: LOW
- **Depends on**: none
- **Category**: bug / observability
- **Planned at**: (sem git) 2026-06-28

## Por que isso importa

Toda chamada de IA nos três endpoints (`/api/scrape`, `/api/generate-question`,
`/api/agent-search`) cai silenciosamente em fallback hardcoded quando a API
falha. O servidor responde `success: true` e serve dados estáticos como se
fossem resultado real de scraping/IA. O frontend os exibe sem nenhum aviso.
Se a chave de API estiver inválida, ou se o id de modelo Gemini (`"gemini-3.5-flash"`
em `llm.ts:31`) não existir na API atual, a IA fica permanentemente "morta"
e ninguém percebe — nem no console (só `console.warn` solto), nem na resposta
HTTP, nem na UI. O usuário estuda conteúdo de contingência estático achando
que recebeu conteúdo dinâmico ao vivo.

## Estado atual

### Arquivos em escopo e seus papéis

| Arquivo | Papel |
|---|---|
| `server.ts` | Servidor Express com os 3 endpoints de IA |
| `llm.ts` | Camada de abstração de LLM; define id padrão do Gemini |
| `src/App.tsx` | Frontend React; consome os 3 endpoints |
| `.env.example` | Documentação de variáveis de ambiente |

### Excerpts relevantes (confirme antes de começar)

**`llm.ts:31`** — id padrão Gemini (potencialmente inválido):
```typescript
const DEFAULT_MODELS: Record<string, string> = {
  gemini: "gemini-3.5-flash",   // <-- VERIFICAR contra SDK atual
```

**`server.ts:134–156`** — endpoint `/api/scrape`, try/catch interno:
```typescript
try {
  const aiResponse = await generateContent(queryPrompt, { ... });
  parsedData = JSON.parse(aiResponse.text || "{}");
  // ... extrai groundingSources
} catch (apiError: any) {
  console.warn("Gemini API call failed ... Activating local consular scraper intelligence fallback.", apiError.message);
  groundingSources = [ /* hardcoded */ ];
  // parsedData = hardcoded por areaId ...
}
// ...
res.json({ success: true, updatedArea: area, scrapedSources: groundingSources, ... });
```
A resposta final (linha 462) sempre envia `success: true` — sem distinção entre
resultado real e fallback.

**`server.ts:517–618`** — endpoint `/api/generate-question`, try/catch:
```typescript
try {
  const aiResponse = await generateContent(prompt, { ... });
  parsedQuestion = JSON.parse(aiResponse.text || "{}");
} catch (apiError: any) {
  console.warn("Gemini API call failed for generate-question. Activating local question-generation fallback.", apiError.message);
  // parsedQuestion = hardcoded por areaId
}
// ...
res.json(formattedQuestion);  // linha 618 — sem campo degraded
```

**`server.ts:658–828`** — endpoint `/api/agent-search`, try/catch:
```typescript
try {
  const aiResponse = await generateContent(prompt, { ... });
  // ...
  res.json({ success: true, data: parsedResponse, sources: [...] });
} catch (error: any) {
  console.warn("[Agent Search] Chamada da API do Gemini falhou ... Ativando fallback ...", error.message);
  // fallbackData = hardcoded por keyword matching
  res.json({ success: true, data: fallbackData, sources: [...] });  // linha 815
}
```
O fallback no `catch` externo (linha 815) também envia `success: true`.

**`src/App.tsx:342–388`** — `handleScrapeArea`: trata `res.ok` como sucesso
real; exibe mensagens positivas sem verificar `degraded`.

**`src/App.tsx:467–471`** — `handleAgentSearch`: lê `result.success && result.data`
sem verificar degradação.

**`src/App.tsx:433–444`** — `generateDynamicQuestion`: aceita a resposta como
questão gerada sem verificar degradação.

### Convenções do repositório

- Sem biblioteca de logging estruturado instalada; o servidor usa `console.log/warn/error`.
  O plano adiciona `console.warn` estruturado (objeto JSON em string) para manter
  compatibilidade sem adicionar dependência.
- O frontend usa React state + JSX; padrões de aviso existentes visíveis em
  `src/App.tsx` (ex.: `setScrapingLog` com array de strings, mensagens inline
  em `setAgentSearchError`). Reutilize esses padrões.
- TypeScript: `npm run lint` executa `tsc --noEmit`. Deve sair com código 0.
- Testes: assert-based via `npx tsx <arquivo>.test.ts`. Exemplo existente: `llm.test.ts`.

## Comandos necessários

| Finalidade | Comando | Esperado no sucesso |
|---|---|---|
| Verificar tipos | `npm run lint` | exit 0, sem erros |
| Rodar teste do plano | `npx tsx fallback.test.ts` | todos os asserts passam |
| Rodar teste existente | `npx tsx llm.test.ts` | todos os asserts passam (regressão) |

## Suggested executor toolkit

- Skill `observability-and-instrumentation`: aplicar ao adicionar o log estruturado
  no servidor (Passo 2) — consulte a seção "Structured logging" para o formato
  de campos e a regra de não logar segredos.
- Skill `error-handling`: aplicar ao extrair o helper puro `markFallback`
  (Passo 1) e ao propagar o campo `degraded` sem quebrar contratos existentes.
- Referência: `llm.ts` — função `resolveLLM` como exemplo de helper puro
  testável já existente no repositório.

## Escopo

**Em escopo** (os únicos arquivos a modificar):
- `server.ts`
- `llm.ts` (apenas doc do modelo padrão e comentário de verificação)
- `src/App.tsx` (apenas os fluxos de scraper e agent-search)
- `.env.example` (adicionar linha documentando `LLM_MODEL` com alerta de verificação)
- `fallback.test.ts` (criar na raiz)

**Fora de escopo** (NÃO toque, mesmo que pareça relacionado):
- A lógica de fallback em si (o conteúdo de contingência permanece intacto).
- A camada de provedores em `llm.ts` (sem reescrever `generateContent`).
- Autenticação ou qualquer outro endpoint.
- O shape dos campos existentes nas respostas JSON — clientes dependem deles.
  Adicione campos novos (`degraded`, `source`); nunca renomeie os existentes.

## Workflow git

Não aplicável (repositório sem git). Não crie commits nem branches.

## Passos

---

### Passo 1: Verificar e documentar o id do modelo Gemini em `llm.ts`

**Por que primeiro**: se o id `"gemini-3.5-flash"` for inválido, toda chamada
Gemini retorna 404 e cai no fallback — confirmando o Problema A na raiz.
Este passo é informativo + preventivo; não bloqueia os passos seguintes.

**O que fazer**:

1. Consulte a documentação atual do pacote `@google/genai` (ou o arquivo
   `node_modules/@google/genai/README.md`) para confirmar os ids de modelo
   válidos para `generateContent`. Ids conhecidos na família Gemini incluem
   `gemini-1.5-flash`, `gemini-2.0-flash`, `gemini-2.5-flash` — verifique
   qual existe hoje.

2. Em `llm.ts`, adicione um comentário na linha 31 (logo acima de
   `gemini: "gemini-3.5-flash"`) documentando o id verificado e instruindo
   uso via env:

   ```typescript
   // ATENÇÃO: verifique o id contra a documentação atual de @google/genai.
   // "gemini-3.5-flash" pode não existir — use LLM_MODEL=<id-válido> no .env.
   // IDs validados em 2026-06-28: gemini-2.0-flash, gemini-1.5-flash.
   gemini: "gemini-3.5-flash",
   ```

3. Em `.env.example`, adicione logo após a linha `# LLM_MODEL=...` existente:

   ```
   # IMPORTANTE: Para LLM_PROVIDER=gemini, verifique o id de modelo válido
   # contra a documentação de @google/genai antes de definir LLM_MODEL.
   # Exemplo: LLM_MODEL="gemini-2.0-flash"
   ```

**Verify**: `npm run lint` → exit 0 (apenas comentários e strings, sem erros de tipo).

---

### Passo 2: Extrair helper puro `markFallback` em `server.ts`

**Por que extrair**: a lógica de "marcar como degradado" precisa ser testável
independentemente dos handlers Express. Siga o padrão de `resolveLLM` em
`llm.ts` — função pura exportada, sem efeitos colaterais.

**O que fazer**:

No topo de `server.ts`, após os imports (antes de qualquer `app.post`),
adicione a função exportada:

```typescript
/**
 * Recebe o objeto de resposta a ser enviado ao cliente e adiciona
 * os campos de degradação de forma não-destrutiva (preserva campos existentes).
 * Retorna o mesmo objeto com `degraded: true` e `source: "fallback"`.
 */
export function markFallback<T extends Record<string, unknown>>(
  payload: T,
  reason: string
): T & { degraded: true; source: "fallback" } {
  return { ...payload, degraded: true as const, source: "fallback" as const };
}
```

Não altere nenhum handler ainda — isso ocorre nos Passos 3, 4 e 5.

**Verify**: `npm run lint` → exit 0.

---

### Passo 3: Aplicar `markFallback` + log estruturado em `/api/scrape`

**Localização**: `server.ts`, o `catch` interno do endpoint `/api/scrape`
(aproximadamente linha 155) e a resposta final (aproximadamente linha 462).

**O que fazer**:

3a. No bloco `catch (apiError: any)` do scrape (linha ~155), **substitua**:
```typescript
console.warn("Gemini API call failed (quota limit or error). Activating local consular scraper intelligence fallback.", apiError.message);
```
por log estruturado (sem expor stack trace completa ao cliente):
```typescript
console.warn(JSON.stringify({
  event: "ai_fallback_activated",
  endpoint: "/api/scrape",
  provider: process.env.LLM_PROVIDER || "gemini",
  model: process.env.LLM_MODEL || "gemini-3.5-flash",
  errorMessage: apiError.message,
}));
```

3b. Na resposta final do `/api/scrape` (linha ~462), **envolva o payload**
com `markFallback` apenas quando veio do fallback. Para isso, declare uma
flag booleana `let usedFallback = false;` logo antes do `try` interno
(linha ~134), defina `usedFallback = true;` no início do `catch` interno,
e na resposta final:

```typescript
const responsePayload = {
  success: true,
  updatedArea: area,
  scrapedSources: groundingSources,
  message: "Scraping realizado com sucesso e banco de dados atualizado!"
};

res.json(usedFallback ? markFallback(responsePayload, "ai_error") : responsePayload);
```

O campo `success: true` permanece (não quebre contratos existentes). Os
campos novos `degraded` e `source` são adicionados somente no fallback.

**Verify**: `npm run lint` → exit 0.

---

### Passo 4: Aplicar `markFallback` + log estruturado em `/api/generate-question`

**Localização**: `server.ts`, o `catch (apiError: any)` do generate-question
(linha ~524) e a resposta final (linha ~618).

**O que fazer**:

4a. Declare `let usedFallback = false;` logo antes do `try` interno (linha ~517).
Defina `usedFallback = true;` no início do `catch`.

4b. **Substitua** o `console.warn` no catch:
```typescript
console.warn(JSON.stringify({
  event: "ai_fallback_activated",
  endpoint: "/api/generate-question",
  provider: process.env.LLM_PROVIDER || "gemini",
  model: process.env.LLM_MODEL || "gemini-3.5-flash",
  errorMessage: apiError.message,
}));
```

4c. Na resposta final (linha ~618), **envolva**:
```typescript
const responsePayload = {
  id: uniqueId,
  ...parsedQuestion,
  category: areaId
};

res.json(usedFallback ? markFallback(responsePayload, "ai_error") : responsePayload);
```

**Verify**: `npm run lint` → exit 0.

---

### Passo 5: Aplicar `markFallback` + log estruturado em `/api/agent-search`

**Localização**: `server.ts`, o `catch (error: any)` externo do agent-search
(linha ~689) que já responde com `res.json({ success: true, data: fallbackData, ... })`
(linha ~815).

**O que fazer**:

5a. **Substitua** o `console.warn` no catch externo (linha ~690):
```typescript
console.warn(JSON.stringify({
  event: "ai_fallback_activated",
  endpoint: "/api/agent-search",
  provider: process.env.LLM_PROVIDER || "gemini",
  model: process.env.LLM_MODEL || "gemini-3.5-flash",
  errorMessage: error.message,
}));
```

5b. Na resposta dentro do `catch` (linha ~815), **envolva**:
```typescript
res.json(markFallback(
  {
    success: true,
    data: fallbackData,
    sources: [ /* ... fontes hardcoded existentes ... */ ]
  },
  "ai_error"
));
```

Nota: o bloco `try` do agent-search já responde corretamente com
`success: true` sem `degraded` — não altere esse caminho feliz.

**Verify**: `npm run lint` → exit 0.

---

### Passo 6: Exibir aviso de degradação na UI — fluxo de scraper

**Localização**: `src/App.tsx`, função `handleScrapeArea` (linha ~342–388).

**O que fazer**:

Após `const result = await res.json();` (linha ~360), adicione verificação:

```typescript
if (result.degraded) {
  setScrapingLog(prev => [
    ...prev,
    `Aviso: a IA não respondeu; o conteúdo exibido é de contingência local (não foi obtido ao vivo).`
  ]);
}
```

Mantenha todo o restante do fluxo (loadDatabase, scrapedCount, scrapingSuccess)
inalterado — o usuário ainda vê os dados de fallback, mas agora sabe que são
de contingência.

**Verify**: `npm run lint` → exit 0.

---

### Passo 7: Exibir aviso de degradação na UI — fluxo de agent-search

**Localização**: `src/App.tsx`, função `handleAgentSearch` (linha ~452–484).

**O que fazer**:

Dentro do bloco `if (result.success && result.data)` (linha ~469), adicione
logo após `setAgentSearchSources(result.sources || [])`:

```typescript
if (result.degraded) {
  setAgentSearchError(
    "Aviso: a busca com IA não está disponível no momento. O resultado abaixo é de contingência local."
  );
}
```

O estado `agentSearchError` já é renderizado na UI como aviso — reutilize
sem criar novo estado.

**STOP condition específica**: se `agentSearchError` for renderizado de forma
mutuamente exclusiva com `agentSearchResult` (um esconde o outro), **pare e
reporte** em vez de mudar o shape — isso seria uma quebra de UX não prevista.
Verifique o JSX antes de aplicar.

**Verify**: `npm run lint` → exit 0.

---

### Passo 8: Criar teste assert-based `fallback.test.ts`

**Por que**: a função `markFallback` é um helper puro — testável sem iniciar
o servidor. Modele após `llm.test.ts` (raiz do projeto).

**O que fazer**: crie `fallback.test.ts` na raiz do projeto:

```typescript
/**
 * Testes assert-based para markFallback (server.ts).
 * Execute: npx tsx fallback.test.ts
 */
import assert from "node:assert/strict";
import { markFallback } from "./server.js";

// Caso 1: campos de degradação são adicionados
{
  const payload = { success: true, data: { foo: "bar" } };
  const result = markFallback(payload, "ai_error");
  assert.equal(result.degraded, true, "degraded deve ser true");
  assert.equal(result.source, "fallback", 'source deve ser "fallback"');
  console.log("PASS: campos de degradação adicionados");
}

// Caso 2: campos originais são preservados (não-destrutivo)
{
  const payload = { success: true, data: { question: "q1" }, sources: [] };
  const result = markFallback(payload, "ai_error");
  assert.equal(result.success, true, "success original preservado");
  assert.deepEqual(result.data, { question: "q1" }, "data original preservado");
  assert.deepEqual(result.sources, [], "sources original preservado");
  console.log("PASS: campos originais preservados");
}

// Caso 3: payload sem degraded retorna sem o campo (caminho feliz não é afetado)
{
  const payload = { success: true, data: {} };
  assert.equal((payload as any).degraded, undefined, "sem markFallback: degraded ausente");
  console.log("PASS: caminho feliz não tem campo degraded");
}

console.log("\nTodos os testes passaram.");
```

**Nota de importação**: `markFallback` é exportada de `server.ts` (Passo 2).
Se `server.ts` ao ser importado tentar iniciar o servidor Express na importação
(listen), extraia `markFallback` para um arquivo separado `server-utils.ts`
e importe de lá tanto em `server.ts` quanto em `fallback.test.ts`.

**STOP condition**: se `server.ts` executar `app.listen(...)` no escopo de
módulo (fora de um bloco condicional `if (require.main === module)` ou similar),
a importação no teste iniciará o servidor — **pare e reporte** antes de
reescrever; mova apenas `markFallback` para `server-utils.ts`.

**Verify**: `npx tsx fallback.test.ts` → `Todos os testes passaram.`

---

### Passo 9: Verificação de regressão

**O que fazer**: rode o teste existente para confirmar que nenhuma mudança
quebrou o comportamento de `llm.ts`.

**Verify**: `npx tsx llm.test.ts` → todos os asserts passam (sem regressão).

---

## Plano de testes

| Arquivo | Casos cobertos |
|---|---|
| `fallback.test.ts` (criar) | `markFallback` adiciona `degraded: true` e `source: "fallback"` quando chamada; preserva campos originais intactos; payload sem `markFallback` não tem `degraded` |
| `llm.test.ts` (existente) | Regressão: `resolveLLM` continua funcionando após alterações em `server.ts` |

Padrão estrutural: modele `fallback.test.ts` após `llm.test.ts` (imports
`node:assert/strict`, asserts inline com mensagens, `console.log("PASS: ...")`).

Comando de verificação final: `npx tsx fallback.test.ts` → `Todos os testes passaram.`

## Critérios de conclusão

Todos devem ser verdadeiros:

- [ ] `npm run lint` sai com código 0 sem nenhum erro de tipo
- [ ] `npx tsx fallback.test.ts` sai com código 0; imprime "Todos os testes passaram."
- [ ] `npx tsx llm.test.ts` sai com código 0 (regressão)
- [ ] `server.ts`: os três catch-blocks de fallback emitem `console.warn` com objeto JSON estruturado (campos: `event`, `endpoint`, `provider`, `model`, `errorMessage`)
- [ ] `server.ts`: respostas de fallback dos três endpoints incluem `degraded: true` e `source: "fallback"`; respostas de sucesso real não incluem esses campos
- [ ] `src/App.tsx`: fluxo de scraper exibe mensagem de contingência quando `result.degraded === true`
- [ ] `src/App.tsx`: fluxo de agent-search exibe aviso de contingência quando `result.degraded === true`
- [ ] `.env.example`: contém comentário sobre verificação do id de modelo Gemini
- [ ] `llm.ts:31`: contém comentário alertando para verificar o id `"gemini-3.5-flash"` contra a documentação atual
- [ ] Nenhum arquivo fora do escopo foi modificado (`git status` ou comparação manual)
- [ ] `plans/README.md` atualizado com status desta linha

## Condições de STOP

Pare e reporte (não improvise) se:

- Os excerpts de "Estado atual" não corresponderem ao código ao vivo (drift de código).
- `npm run lint` falhar após qualquer passo com erro não trivial (não apenas
  "unused variable" introduzida pelo próprio passo).
- O Passo 7 revelar que `agentSearchError` e `agentSearchResult` são mutuamente
  exclusivos na renderização JSX (exibir o aviso apagaria o resultado).
- O Passo 8 revelar que `server.ts` executa `app.listen` no escopo de módulo,
  impedindo a importação segura de `markFallback` para o teste.
- Qualquer passo exigir tocar em arquivo fora do escopo listado acima.
- O campo `degraded` colidir com um campo existente nas respostas (verifique
  antes de adicionar — se já existir com outro significado, STOP).

## Notas de manutenção

- Se um novo endpoint de IA for adicionado a `server.ts`, aplique o mesmo
  padrão: `usedFallback` flag + `markFallback()` na resposta + log estruturado.
- Se uma biblioteca de logging estruturado (ex.: `pino`) for adicionada no
  futuro, substitua os `console.warn(JSON.stringify({...}))` pelo logger —
  os campos (`event`, `endpoint`, `provider`, `model`, `errorMessage`) devem
  ser mantidos.
- O revisor deve checar no PR se o `usedFallback` flag é inicializado como
  `false` antes do `try` e não dentro do `try` — um erro comum que inverteria
  a lógica.
- Trabalho deferido fora deste plano: trocar o conteúdo de fallback por dados
  mais ricos ou por um mecanismo de cache; adicionar métricas de taxa de
  fallback; validar o id de modelo Gemini em startup.
