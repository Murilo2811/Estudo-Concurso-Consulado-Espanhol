# Plan 001: Placar do quiz corrigido — sem dupla contagem e com embaralhamento uniforme

> **Instruções ao executor**: Siga este plano passo a passo. Execute cada
> comando de verificação e confirme o resultado esperado antes de avançar.
> Se qualquer condição da seção "STOP conditions" ocorrer, PARE e reporte —
> não improvise. Ao concluir, atualize a linha de status deste plano em
> `plans/README.md`.
>
> **Drift check (execute primeiro)**: Como este repositório não usa git,
> compare manualmente os excerpts de "Current state" abaixo contra o código
> vivo em `src/App.tsx` antes de prosseguir. Se algum trecho não bater,
> trate como STOP condition.

## Status

- **Priority**: P1
- **Effort**: S
- **Risk**: LOW
- **Depends on**: none
- **Category**: bug
- **Planned at**: (sem git) 2026-06-28

## Why this matters

O quiz salva um `score` em `quizHistory` que pode exceder `total` quando o
usuário acerta a última questão, porque `nextQuestion` soma o acerto sobre um
`quizScore` que já foi incrementado por `submitAnswer`. A "Aprovação
Média"/"Acierto Promedio" do dashboard é calculada como `score/total` por
item do histórico; com a dupla contagem ela pode superar 100%, quebrando a
confiança do estudante nos seus resultados. Adicionalmente, o embaralhamento
com `Array.sort(() => 0.5 - Math.random())` produz distribuição não-uniforme
(bias sistemático em engines V8), favorecendo questões do início do array e
reduzindo a validade do treinamento.

## Current state

Arquivos envolvidos:

- `src/App.tsx` — componente raiz; contém toda a lógica do quiz (funções
  `startQuiz`, `submitAnswer`, `nextQuestion`).
- `src/lib/shuffle.ts` — **não existe ainda**; será criado neste plano.
- `src/lib/shuffle.test.ts` — **não existe ainda**; será criado neste plano.

### Excerpt 1 — `submitAnswer` (src/App.tsx, linhas 491–515)

```typescript
const submitAnswer = () => {
  if (selectedOptionIndex === null || quizSubmitted) return;

  const currentQuestion = quizQuestions[currentQuestionIndex];
  const isCorrect = selectedOptionIndex === currentQuestion.correctIndex;

  if (isCorrect) {
    setQuizScore(prev => prev + 1);   // <-- incrementa quizScore
  }

  setQuizSubmitted(true);
  setShowExplanation(true);
  // ... saveProgress ...
};
```

### Excerpt 2 — `nextQuestion` — branch de finalização (src/App.tsx, linhas 517–546)

```typescript
const nextQuestion = () => {
  if (currentQuestionIndex + 1 < quizQuestions.length) {
    // ... avança questão ...
  } else {
    // Quiz finished, save score
    const currentQuestion = quizQuestions[0];
    const categoryName = ...;
    const newHistoryItem = {
      date: ...,
      category: categoryName,
      score: quizScore + (selectedOptionIndex === quizQuestions[currentQuestionIndex].correctIndex ? 1 : 0),
      //     ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
      //     BUG: re-soma o acerto da última questão; quizScore já a inclui
      total: quizQuestions.length
    };
    saveProgress({ ...progress, quizHistory: [newHistoryItem, ...] });
    setCurrentView("dashboard");
    alert(`... ${newHistoryItem.score}/${newHistoryItem.total}`);
  }
};
```

### Excerpt 3 — `startQuiz` — embaralhamento (src/App.tsx, linha 413)

```typescript
const shuffled = questions.sort(() => 0.5 - Math.random());
```

### Fluxo confirmado (premissa crítica do Bug 1)

O botão "Próxima Questão" só é renderizado quando `quizSubmitted === true`.
Logo, `nextQuestion` só pode ser chamada após `submitAnswer` ter rodado para
a questão atual — incluindo a última. Portanto, `quizScore` **já inclui** o
ponto da última questão no momento em que `nextQuestion` é chamada.

### Padrão de teste do repositório

Arquivo de referência: `llm.test.ts` (raiz).  
Padrão: TypeScript puro com `import assert from "node:assert"`. Sem
framework, sem `describe`/`it`. Executado com `npx tsx <arquivo>.test.ts`.

## Commands you will need

| Propósito             | Comando                              | Esperado em sucesso                        |
|-----------------------|--------------------------------------|--------------------------------------------|
| Typecheck / lint      | `npm run lint`                       | exit 0, sem erros                          |
| Rodar teste do helper | `npx tsx src/lib/shuffle.test.ts`    | imprime `OK: ...` e exit 0                 |
| Verificar scope       | `git status` (N/A — sem git)         | inspecionar manualmente os arquivos abertos|

## Suggested executor toolkit

- Skill `debugging-and-error-recovery`: use para verificar o fluxo
  `submitAnswer → nextQuestion` antes de alterar qualquer linha; confirme
  que `quizSubmitted` é o único guard antes de `nextQuestion` ser chamável.
- Skill `react-patterns`: consulte se houver dúvida sobre o contrato de
  closures em `setState` (lembre que `quizScore` dentro de `nextQuestion` é
  o valor do render atual, não o valor pendente do `setQuizScore` de
  `submitAnswer` — mas como `nextQuestion` é chamado em um clique posterior,
  o estado já foi commitado pelo React).

## Scope

**Em escopo** (os únicos arquivos que você deve modificar/criar):

- `src/App.tsx` — dois pontos cirúrgicos; veja os passos.
- `src/lib/shuffle.ts` — criar (extrai a função de embaralhamento).
- `src/lib/shuffle.test.ts` — criar (teste assert-based da função pura).

**Fora de escopo** (não toque, mesmo que pareça relacionado):

- `src/components/Dashboard.tsx` — código morto; tratado em outro plano.
  Não altere mesmo que a dupla contagem apareça espelhada lá.
- Backend (`server/`, `api/`, `*.server.ts`) — nenhuma lógica de pontuação
  vive no servidor; não há alteração necessária.
- Sistema de TTS — nenhuma interação com o quiz score.
- Qualquer outro componente ou hook além de `src/App.tsx`.

## Git workflow

Repositório sem git. Não crie commits nem branches. Ao terminar, atualize
`plans/README.md` com status `DONE`.

## Steps

### Step 1: Criar o helper de embaralhamento `src/lib/shuffle.ts`

Crie o arquivo `src/lib/shuffle.ts` com o conteúdo abaixo.
A função não muta o array original (cria uma cópia antes de embaralhar).

```typescript
/**
 * Retorna uma nova cópia do array embaralhada com Fisher-Yates.
 * Não muta o array original.
 */
export function shuffleArray<T>(array: readonly T[]): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
```

**Verificar**: `npm run lint` → exit 0, sem erros em `src/lib/shuffle.ts`.

### Step 2: Criar o teste do helper `src/lib/shuffle.test.ts`

Crie o arquivo `src/lib/shuffle.test.ts` com o conteúdo abaixo.
Modele-o estruturalmente no padrão de `llm.test.ts` (assert puro + npx tsx).

```typescript
/**
 * Testes assert-based para shuffleArray.
 * Rodar: npx tsx src/lib/shuffle.test.ts
 */
import assert from "node:assert";
import { shuffleArray } from "./shuffle";

// Não muta o original
const original = [1, 2, 3, 4, 5];
const result = shuffleArray(original);
assert.deepStrictEqual(original, [1, 2, 3, 4, 5], "original não deve ser mutado");

// Mantém todos os elementos (mesmos elementos, mesma quantidade)
assert.strictEqual(result.length, original.length, "comprimento deve ser preservado");
assert.deepStrictEqual([...result].sort((a, b) => a - b), [1, 2, 3, 4, 5], "elementos devem ser preservados");

// Array de um elemento retorna cópia com o mesmo elemento
const single = shuffleArray([42]);
assert.deepStrictEqual(single, [42], "array unitário deve retornar [42]");

// Array vazio retorna array vazio
assert.deepStrictEqual(shuffleArray([]), [], "array vazio deve retornar []");

// Uniformidade estatística mínima: em 1000 execuções, cada posição deve
// aparecer como primeiro elemento pelo menos uma vez (evita bias total).
const counts = new Array(5).fill(0);
for (let i = 0; i < 1000; i++) {
  counts[shuffleArray([0, 1, 2, 3, 4])[0]]++;
}
for (let pos = 0; pos < 5; pos++) {
  assert.ok(counts[pos] > 0, `posição ${pos} nunca apareceu como primeiro — bias detectado`);
}

console.log("OK: shuffleArray — Fisher-Yates, sem mutação, distribuição uniforme");
```

**Verificar**: `npx tsx src/lib/shuffle.test.ts` → imprime `OK: shuffleArray ...` e exit 0.

### Step 3: Substituir o embaralhamento viciado em `src/App.tsx`

Localize a linha 413 (aproximadamente):

```typescript
const shuffled = questions.sort(() => 0.5 - Math.random());
```

Substitua por:

```typescript
const shuffled = shuffleArray(questions);
```

Adicione o import no topo do arquivo (junto dos outros imports de módulos
locais, ex.: onde `./llm` ou outros helpers são importados):

```typescript
import { shuffleArray } from "./lib/shuffle";
```

**Verificar**: `npm run lint` → exit 0. Confirme que não há mais nenhuma
ocorrência de `questions.sort` em `src/App.tsx`:
busque pela string `.sort(() =>` — não deve aparecer no arquivo.

### Step 4: Corrigir a dupla contagem na finalização do quiz em `src/App.tsx`

Localize a linha ~530 dentro da branch `else` de `nextQuestion`:

```typescript
score: quizScore + (selectedOptionIndex === quizQuestions[currentQuestionIndex].correctIndex ? 1 : 0),
```

Substitua por:

```typescript
score: quizScore,
```

Raciocínio: `submitAnswer` já incrementou `quizScore` para a última questão.
`nextQuestion` é chamada apenas após `quizSubmitted === true`, ou seja, após
`submitAnswer` ter rodado — `quizScore` já está atualizado quando este trecho
executa.

**Verificar**: `npm run lint` → exit 0.

Confirme visualmente que `newHistoryItem.score` nunca pode exceder
`newHistoryItem.total` (ambos do mesmo comprimento `quizQuestions.length`).

### Step 5: Verificação final integrada

Execute em sequência:

```
npm run lint
npx tsx src/lib/shuffle.test.ts
```

Ambos devem terminar com exit 0. Inspecione manualmente `src/App.tsx` nas
linhas ~413 e ~530 para confirmar as duas alterações.

## Test plan

**Novos testes** em `src/lib/shuffle.test.ts` (criado no Step 2):

| Caso                       | O que verifica                                           |
|----------------------------|----------------------------------------------------------|
| Não muta o original        | O array passado não é modificado in-place               |
| Preserva comprimento       | `result.length === original.length`                     |
| Preserva elementos         | Mesmos elementos após sort numérico                     |
| Array unitário             | `shuffleArray([42])` retorna `[42]`                     |
| Array vazio                | `shuffleArray([])` retorna `[]`                         |
| Uniformidade (1000 runs)   | Cada posição aparece pelo menos 1× como primeiro        |

O teste da regra de pontuação (Bug 1) é lógica de estado React acoplada ao
componente; extração de um helper puro exigiria refactor grande (fora de
escopo). A cobertura é feita via: (a) inspeção de código confirmada pelos
excerpts do Step 4, e (b) o próprio plano documenta a premissa como STOP
condition verificável.

**Rodar**: `npx tsx src/lib/shuffle.test.ts` → 6 asserts passam, imprime
`OK: shuffleArray ...`.

## Done criteria

- [ ] `npm run lint` exits 0
- [ ] `npx tsx src/lib/shuffle.test.ts` exits 0, imprime `OK: shuffleArray ...`
- [ ] `src/App.tsx` linha ~413: contém `shuffleArray(questions)`, não `questions.sort`
- [ ] `src/App.tsx` linha ~530: contém `score: quizScore,`, não a expressão ternária anterior
- [ ] `src/lib/shuffle.ts` existe e exporta `shuffleArray`
- [ ] `src/lib/shuffle.test.ts` existe com os 6 casos de teste
- [ ] Nenhum arquivo fora da lista de escopo foi modificado
- [ ] `plans/README.md` atualizado com status `DONE` para este plano

## STOP conditions

Pare e reporte (não improvise) se:

- O trecho em `nextQuestion` (linha ~530) **não** contiver a expressão
  ternária `quizScore + (selectedOptionIndex === ... ? 1 : 0)` — a premissa
  do bug pode ter mudado; releia o fluxo antes de alterar.
- `quizSubmitted` **não** for o único guard impedindo que `nextQuestion` seja
  chamada antes de `submitAnswer` — se houver outra forma de chamar
  `nextQuestion` sem `quizSubmitted === true`, a correção do Step 4 precisa
  ser revisada.
- `npm run lint` falhar em `src/App.tsx` após o Step 3 ou Step 4 com erro
  de tipo não relacionado ao import de `shuffleArray` (indicaria regressão).
- O arquivo `src/lib/shuffle.ts` já existir com conteúdo diferente — não
  sobrescreva sem inspecionar e reportar.

## Maintenance notes

- **Pontuação acoplada ao estado React**: a lógica de `score` final em
  `nextQuestion` depende de `quizScore` ser o valor commitado pelo render
  anterior. Se no futuro `submitAnswer` e `nextQuestion` forem combinadas
  em um único handler (ex.: auto-avanço), a premissa mudará — o score final
  precisará ser calculado localmente, não lido de `quizScore`.
- **Teste de integração ausente**: nenhum teste cobre o fluxo completo
  "responder N questões → verificar score salvo em quizHistory". Se o
  componente for refatorado para React Server Components ou Context, adicionar
  testes de integração (React Testing Library) passa a ser prioritário.
- **Fisher-Yates depende de `Math.random`**: se no futuro for necessário
  reproductibilidade (seed) nos testes de shuffle de questões, substituir
  por um PRNG seeded. O helper em `src/lib/shuffle.ts` é o ponto correto
  para essa mudança.
