# Prompt 01 — Estrutura `src/`, Domínio, Utilitários e Testes Unitários

## Objetivo

Organizar a estrutura de pastas definida em `docs/PROJECT_SPEC.md`, limpar arquivos de template obsoletos do Expo (se houver), implementar a camada pura de domínio/utilitários e configurar a base de testes unitários.

## Branch e Git Flow

- Crie a branch `feature/domain-and-utils` a partir de `develop`.
- Siga todas as regras de `AGENTS.md`.

## Tarefas

1. **Estrutura e limpeza inicial**
   - Verifique como o Expo Router está configurado (`app/` na raiz vs `src/app/`). Adote `src/` como raiz do código-fonte conforme `docs/PROJECT_SPEC.md` e ajuste `tsconfig.json` (incluindo path alias `@/* -> src/*`) se necessário.
   - Remova arquivos de boilerplate do template inicial do Expo que não pertencem ao BudgetWise, preservando o entrypoint funcional mínimo para o app compilar.

2. **Camada `src/domain/`**
   - `src/domain/constants/expense.ts`: constantes `EXPENSE_TYPE` (`FIXED`, `VARIABLE`) e `CATEGORY_TYPE` (`VARIABLE`, `SYSTEM`).
   - `src/domain/types/index.ts`: tipos utilitários (`YearMonth`, `IsoDateString`, `ExpenseFilters`, `MonthlySummary`, `CategorySummaryItem`, `TypeSummaryItem`, inputs de criação/edição).
   - `src/domain/entities/index.ts`: interfaces estritas para `Category`, `Service`, `Plan`, `FixedExpense`, `Expense` e `FixedExpenseWithDetails` / `ExpenseWithCategory`.

3. **Camada `src/utils/` (100% pura, sem dependência de UI ou SQLite)**
   - `src/utils/currency.ts`:
     - `formatCurrency(amountCents: number): string` -> formata em `R$ 1.234,56` (pt-BR) sem usar aritmética imprecisa.
     - `parseCurrencyInputToCents(raw: string): number` -> aceita entradas como `"183,50"`, `"R$ 1.250,90"`, `"59.90"`, `"100"` e converte com precisão para centavos inteiros usando parsing textual/inteiro.
     - `formatCentsToInput(amountCents: number): string` -> formata para preenchimento em campo de edição (`"59,90"`).
   - `src/utils/dates.ts`:
     - `getCurrentYearMonth(referenceDate?: Date): YearMonth`
     - `getTodayIsoDate(referenceDate?: Date): IsoDateString`
     - `getPreviousYearMonth(yearMonth: YearMonth): YearMonth` (tratar virada `2026-01 -> 2025-12`)
     - `getNextYearMonth(yearMonth: YearMonth): YearMonth` (tratar virada `2026-12 -> 2027-01`)
     - `getMonthDateRange(yearMonth: YearMonth): { startDate: IsoDateString; endDateExclusive: IsoDateString }`
     - `formatMonthLabel(yearMonth: YearMonth): string` (ex.: `"Agosto de 2026"`)
     - `formatDisplayDate(isoDate: IsoDateString): string` (ex.: `"31/08/2026"`)
     - `isValidIsoDate(value: string): boolean` (validar calendário real, incluindo anos bissextos e rejeitando `2026-02-30`).
     - `buildOccurrenceDateForMonth(startDate: IsoDateString, yearMonth: YearMonth): IsoDateString` (ex.: assinatura iniciada em dia 31 ajustada para o último dia válido de fevereiro).
   - `src/utils/id.ts`:
     - `generateId(): string` usando `Crypto.randomUUID()` de `expo-crypto`.
   - `src/utils/calculations.ts`:
     - `calculatePercentage(partCents: number, totalCents: number): number`
     - `calculateVariationPercentage(currentCents: number, previousCents: number): number | null`

4. **Testes unitários**
   - Configure Jest compatível com Expo/TypeScript (ex.: `jest-expo`) caso ainda não esteja configurado.
   - Escreva testes cobrindo `currency.ts`, `dates.ts` e `calculations.ts`, incluindo casos de borda: centavos (`1999 + 1 = 2000`), valores grandes, strings inválidas, virada de ano, fevereiro bissexto e dia 31 em meses de 30 dias.

## Critérios de pronto

- `npx tsc --noEmit` passa sem erros.
- `npm test` passa com 100% dos testes criados verdes.
- `docs/PROGRESS.md` atualizado.
- Commits organizados seguindo Conventional Commits na branch `feature/domain-and-utils`. Não fazer merge em `develop` automaticamente.
