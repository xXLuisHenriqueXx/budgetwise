# Prompt 03 — Services, Validações, Transações e Motor de Recorrência

## Objetivo

Implementar a camada de regras de negócio (`src/services/`), incluindo validação de entrada, operações transacionais de gastos variáveis/fixos e materialização idempotente das ocorrências mensais de gastos fixos.

## Branch e Git Flow

- Crie a branch `feature/business-services` a partir de `develop`.
- Siga `AGENTS.md` e `docs/PROJECT_SPEC.md`.

## Tarefas

1. **Erros de domínio e validação (`src/services/errors.ts` e `src/services/validation.ts`)**
   - Criar classe `ValidationError` (com mapa de campos para exibição amigável na UI) e `AppError`.
   - Validar antes de qualquer chamada a repository:
     - `title`: obrigatório, mínimo 1 caractere após `trim`.
     - `amountCents`: inteiro estrito e `> 0`.
     - `categoryId`: obrigatório e existente no banco; em gasto variável, deve ser categoria do tipo `VARIABLE`.
     - `expenseDate` / `startDate`: formato válido `YYYY-MM-DD` via `isValidIsoDate`.
     - Para gasto fixo do catálogo: validar se `serviceId` existe, se `planId` pertence ao serviço escolhido e forçar a `categoryId` do serviço (ignorando/rejeitando categorias incompatíveis).

2. **Motor de recorrência (`src/services/fixed-expenses/`)**
   - `syncFixedExpensesForMonth(yearMonth: YearMonth)`:
     - Busca regras em `fixed_expenses` elegíveis para `yearMonth`: `start_date < endDateExclusive` e (`end_date IS NULL` ou `end_date >= startDate`) e (`active = 1` ou `end_date >= startDate`).
     - Para cada regra elegível, verifica se já existe ocorrência em `expenses` para `(fixed_expense_id, yearMonth)` ou registro em `fixed_expense_skips`.
     - Se não existir nem ocorrência nem skip, insere uma nova ocorrência em `expenses` dentro de transação, usando `buildOccurrenceDateForMonth(startDate, yearMonth)`, `billing_month = yearMonth` e snapshot de `title`, `amount_cents` e `category_id`.
     - Deve ser 100% idempotente: chamar várias vezes para o mesmo mês nunca gera duplicatas.
   - `createFixedExpense(input)`:
     - Valida os dados e executa em **uma única transação**:
       1. Cria o registro em `fixed_expenses`.
       2. Gera imediatamente a ocorrência para o mês da `start_date` (e para o mês atual de referência, se aplicável), garantindo que o usuário veja o gasto ao retornar ao dashboard.
   - `updateFixedExpense(id, input)`:
     - Atualiza plano, título personalizado (quando `is_custom`), valor ou status na tabela `fixed_expenses`.
     - **Regra crítica:** nunca alterar ocorrências já gravadas de meses passados. Opcionalmente aceitar flag `applyToCurrentMonth?: boolean` para atualizar apenas a ocorrência do mês corrente, se existir.
   - `toggleFixedExpenseStatus(id, active, referenceDate)`:
     - Ao desativar (`active = false`), define `end_date` para o último dia do mês anterior ou data de referência sem apagar ocorrências históricas.
     - Ao reativar (`active = true`), limpa `end_date` e volta `active = 1`.
   - `listFixedExpenses()`: retorna regras com nome do serviço, nome do plano e categoria.

3. **Casos de uso de gastos (`src/services/expenses/`)**
   - `createVariableExpense(input)`: valida e persiste gasto `VARIABLE`.
   - `updateExpense(id, input)`: valida e atualiza somente o registro específico em `expenses` (preservando histórico de outros meses).
   - `deleteExpense(id)`:
     - Executa em transação: busca o gasto; se for `FIXED` com `fixed_expense_id` e `billing_month`, registra o skip em `fixed_expense_skips` e remove o registro de `expenses`.
     - Garante que reabrir o mês não recrie a ocorrência excluída.
   - `getExpenseById(id)`: retorna gasto com detalhes da categoria e metadados do fixo (se houver).
   - `getMonthlyExpenses(yearMonth, filters)`:
     - Primeiro executa `syncFixedExpensesForMonth(yearMonth)`.
     - Depois consulta `expenseRepository.findByMonthWithFilters(...)`.
   - `getMonthlySummary(yearMonth)`:
     - Garante sincronização do mês selecionado.
     - Retorna `totalCents`, `previousMonthTotalCents`, `variationPercentage`, `byCategory` (com percentuais) e `byType` (`FIXED` e `VARIABLE`).

4. **Testes unitários completos**
   - Testar validação de campos inválidos (valor 0, negativo, decimal não inteiro, data inválida, categoria incompatível).
   - Testar idempotência de `syncFixedExpensesForMonth`.
   - Testar exclusão de ocorrência fixa + reabertura do mês (não deve recriar).
   - Testar atualização de preço de assinatura garantindo preservação do histórico passado.

## Critérios de pronto

- Nenhuma regra de negócio acoplada a React/UI.
- `npx tsc --noEmit` e `npm test` passam sem erros.
- `docs/PROGRESS.md` atualizado.
- Commits organizados na branch `feature/business-services`. Não fazer merge em `develop` automaticamente.
