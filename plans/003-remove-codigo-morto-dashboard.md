# Plan 003: Remover Dashboard.tsx morto e eliminar duplicação do helper getAreaIcon

> **Instruções ao executor**: Siga este plano passo a passo. Execute cada
> comando de verificação e confirme o resultado esperado antes de avançar para
> o próximo passo. Se qualquer condição de STOP ocorrer, pare e reporte — não
> improvise. Quando concluir, atualize a linha de status deste plano em
> `plans/README.md`.
>
> **Drift check (execute primeiro)**: Este repositório NÃO está sob git.
> Em vez do `git diff`, compare os excerpts da seção "Estado atual" com o
> código ao vivo antes de prosseguir. Se o conteúdo não bater, trate como
> condição de STOP.

## Status

- **Priority**: P2
- **Effort**: S
- **Risk**: LOW
- **Depends on**: none
- **Category**: tech-debt
- **Planned at**: (sem git) 2026-06-28
- **Issue**: —

## Por que isso importa

`src/components/Dashboard.tsx` (~303 linhas) nunca é importado por ninguém: o
ponto de entrada `src/main.tsx` renderiza apenas `<App />`, e `src/App.tsx`
define e usa seu próprio dashboard inline junto com sua própria versão de
`getAreaIcon`. Manter o arquivo em disco cria ~300 linhas de código morto, uma
cópia duplicada de `getAreaIcon` que pode divergir silenciosamente do original
em `App.tsx`, e confunde qualquer mantenedor que tente entender de onde o
dashboard vem. A remoção não altera nenhum comportamento em runtime.

## Estado atual

Arquivos relevantes:

- `src/components/Dashboard.tsx` — componente `Dashboard` e helper
  `getAreaIcon` duplicado; **não importado por ninguém** (~303 linhas).
- `src/App.tsx` — renderiza o dashboard inline e define a versão **em uso** de
  `getAreaIcon`; NÃO deve ser tocado.
- `src/main.tsx` — ponto de entrada; renderiza apenas `<App />`.

Evidência de não-uso (excerpts de referência para drift check):

```
# src/components/Dashboard.tsx — definições internas (linhas 34–48)
interface DashboardProps {        // linha 34
export default function Dashboard({  // linha 42
}: DashboardProps) {              // linha 48
```

Resultado do grep de confirmação executado durante o planejamento:

```
grep -rn "components/Dashboard" src/
→ (sem saída — 0 ocorrências)

grep -rn "Dashboard" src/**/*.tsx
→ src/components/Dashboard.tsx:34: interface DashboardProps {
→ src/components/Dashboard.tsx:42: export default function Dashboard({
→ src/components/Dashboard.tsx:48: }: DashboardProps) {
  (somente auto-referências dentro do próprio arquivo)
```

Estrutura atual do diretório `src/components/`:

```
src/components/
  Dashboard.tsx   ← único arquivo; ficará vazio após remoção
```

Convenções do projeto: stack Vite + React 19 + TypeScript. O lint é executado
via `npm run lint` (internamente `tsc --noEmit`).

## Comandos necessários

| Propósito          | Comando                    | Esperado em sucesso          |
|--------------------|----------------------------|------------------------------|
| Typecheck / lint   | `npm run lint`             | exit 0, sem erros            |
| Confirmar ausência | `grep -rn "components/Dashboard" src/` | 0 ocorrências  |
| Confirmar deleção  | `ls src/components/`       | diretório vazio ou ausente   |

## Suggested executor toolkit

- Skill `code-simplification`: aplicar o princípio "remova código morto após
  confirmar que é truly dead" (seção "Redundancy" da skill). Confirme
  Chesterton's Fence: o arquivo não existe por extensibilidade futura — há
  duplicação funcional já ativa em `App.tsx`.

## Escopo

**Em escopo** (único arquivo a modificar/deletar):
- `src/components/Dashboard.tsx` — deletar

**Fora de escopo** (NÃO tocar, mesmo parecendo relacionado):
- `src/App.tsx` — contém o `getAreaIcon` em uso real; não alterar.
- `src/main.tsx` — ponto de entrada; não alterar.
- Qualquer outra refatoração do dashboard inline em `App.tsx`.
- O diretório `src/components/` vazio que sobrará: pode ser deletado
  manualmente se desejado, mas não é requisito deste plano.

## Git workflow

Este repositório não está sob git. Não há branch, commit ou PR a gerenciar.
Recomendação: faça backup manual do arquivo antes de deletar, caso precise
recuperar:

```
cp src/components/Dashboard.tsx /tmp/Dashboard.tsx.bak
```

## Passos

### Passo 1: Confirmar drift — verificar que Dashboard.tsx não é importado

Antes de deletar qualquer coisa, confirme que o estado ao vivo bate com o
planejado.

Execute:

```bash
grep -rn "components/Dashboard" src/
```

**Verificar**: saída vazia (0 linhas). Se aparecer qualquer import real fora de
`Dashboard.tsx` em si, PARE imediatamente — consulte a seção STOP conditions.

Execute também:

```bash
grep -rn "import.*Dashboard" src/
```

**Verificar**: saída vazia ou somente linhas dentro do próprio
`src/components/Dashboard.tsx`. Nenhuma linha em `App.tsx`, `main.tsx` ou
qualquer outro arquivo.

### Passo 2: Deletar src/components/Dashboard.tsx

Com a confirmação do Passo 1 em mãos, delete o arquivo:

```bash
# Opcional: backup antes de deletar
cp "src/components/Dashboard.tsx" "/tmp/Dashboard.tsx.bak"

# Deleção
rm "src/components/Dashboard.tsx"
```

**Verificar**: `ls src/components/` retorna diretório vazio (ou erro de
diretório vazio). O arquivo não deve mais existir.

### Passo 3: Executar lint / typecheck

```bash
npm run lint
```

**Verificar**: exit 0, sem erros de TypeScript. Nenhuma mensagem de módulo não
encontrado. Se qualquer erro aparecer, PARE — veja STOP conditions.

### Passo 4: Confirmar ausência no grep

```bash
grep -rn "components/Dashboard" src/
```

**Verificar**: 0 ocorrências. Esta verificação é o critério machine-checkable
final.

### Passo 5: Atualizar plans/README.md

Marque o status deste plano como `DONE` na tabela de `plans/README.md`.

## Plano de testes

Não se aplica. A mudança é uma deleção pura de código morto — nenhum
comportamento em runtime é alterado, portanto nenhum novo teste é necessário
(YAGNI). A verificação é feita por `npm run lint` (tsc --noEmit) exit 0 e pelo
grep de ausência.

## Done criteria

Machine-checkable. TODOS devem ser verdadeiros:

- [ ] `npm run lint` sai com exit 0 (sem erros de TypeScript)
- [ ] `grep -rn "components/Dashboard" src/` retorna 0 ocorrências
- [ ] `src/components/Dashboard.tsx` não existe mais no sistema de arquivos
- [ ] Nenhum arquivo fora de `src/components/Dashboard.tsx` foi modificado
- [ ] `plans/README.md` atualizado com status `DONE` para este plano

## STOP conditions

Pare e reporte (não improvise) se:

- O grep do Passo 1 retornar qualquer import de `Dashboard` fora do próprio
  `src/components/Dashboard.tsx` — o arquivo não é morto e este plano não deve
  ser executado.
- `npm run lint` falhar após a deleção com erros relacionados a `Dashboard` —
  indica import não detectado durante o planejamento.
- `npm run lint` falhar com erros não relacionados à deleção — problema
  pré-existente; reporte antes de prosseguir.
- Os excerpts de "Estado atual" não corresponderem ao código ao vivo (drift).

## Notas de manutenção

- O diretório `src/components/` ficará vazio após esta deleção. Pode ser
  removido manualmente com `rmdir src/components/`. Não é bloqueante.
- Se no futuro um componente Dashboard for necessário, ele deve ser criado do
  zero integrando-se com o `getAreaIcon` já existente em `src/App.tsx` — não
  copiar do backup.
- Um revisor deve confirmar no diff que apenas `src/components/Dashboard.tsx`
  foi removido e que `src/App.tsx` permanece intacto.
