# Prompt 02 — Camada SQLite, Migrations, Índices, Seed e Repositories

## Objetivo

Implementar toda a infraestrutura de persistência local em SQLite com `expo-sqlite`, garantindo integridade referencial, migrations versionadas, seed idempotente e repositórios com consultas SQL otimizadas.

## Branch e Git Flow

- Crie a branch `feature/sqlite-layer` a partir de `develop` (após a Etapa 01 estar integrada).
- Siga estritamente `AGENTS.md` e o schema da Seção 5 de `docs/PROJECT_SPEC.md`.

## Tarefas

1. **Cliente e controle transacional (`src/database/client.ts`)**
   - Criar inicialização singleton com `openDatabaseAsync('budgetwise.db')`.
   - Executar na abertura:
     - `PRAGMA journal_mode = WAL;`
     - `PRAGMA foreign_keys = ON;`
   - Expor helper `runInTransaction(db, callback)` usando `withExclusiveTransactionAsync` (ou equivalente da versão instalada de `expo-sqlite`) para operações atômicas multi-tabela.

2. **Sistema de migrations (`src/database/migrations/`)**
   - Criar runner em `src/database/migrations/index.ts` baseado em `PRAGMA user_version`.
   - Criar `001_initial_schema.ts` contendo:
     - Tabelas: `categories`, `services`, `plans`, `fixed_expenses`, `expenses`, `fixed_expense_skips`.
     - Constraints `CHECK`, chaves estrangeiras e `UNIQUE` conforme `docs/PROJECT_SPEC.md`.
     - Todos os índices previstos (`expense_date`, `category_id`, `type`, `fixed_expense_id`, e índice único parcial `uq_expenses_fixed_month`).
   - Cada migration deve rodar dentro de transação e atualizar `PRAGMA user_version`.

3. **Seed idempotente (`src/database/seed/index.ts`)**
   - Inserir via `INSERT OR IGNORE` (ou verificação segura por chave única):
     - As 8 categorias iniciais com IDs determinísticos e seus respectivos tipos (`VARIABLE` ou `SYSTEM`).
     - Os 10 serviços de streaming + a opção `Outro serviço (personalizado)` com `is_custom = 1`.
     - Planos iniciais para cada serviço do catálogo (ex.: Netflix com Padrão com anúncios, Padrão e Premium; Spotify com Individual, Duo e Família; etc.), armazenando valores em centavos.
   - Garantir que executar o seed múltiplas vezes não duplique registros nem sobrescreva alterações futuras.

4. **Repositories (`src/database/repositories/`)**
   - `categoryRepository.ts`: `findAll()`, `findByType(type)`, `findById(id)`.
   - `catalogRepository.ts`: `findAllServices()`, `findServiceById(id)`, `findPlansByServiceId(serviceId)`, `findPlanById(id)`.
   - `fixedExpenseRepository.ts`: `create()`, `update()`, `findById()`, `findAllWithDetails()`, `findActiveForMonthRange(startDate, endDateExclusive)`.
   - `expenseRepository.ts`:
     - `create()`, `update()`, `deleteById()`, `findByIdWithCategory()`.
     - `findByMonthWithFilters({ startDate, endDateExclusive, categoryId, type, search })`: montar cláusula `WHERE` parametrizada (`?`) no SQLite, ordenando por `expense_date DESC, created_at DESC`.
     - `getMonthlyTotalCents(startDate, endDateExclusive)` via `SELECT COALESCE(SUM(amount_cents), 0)`.
     - `getTotalsByCategory(startDate, endDateExclusive)` via `GROUP BY category_id` com `JOIN categories`.
     - `getTotalsByType(startDate, endDateExclusive)` via `GROUP BY type`.
     - `existsForFixedExpenseInMonth(fixedExpenseId, billingMonth)`.
     - `addSkip(fixedExpenseId, billingMonth)` e `isSkipped(fixedExpenseId, billingMonth)` para `fixed_expense_skips`.
   - Todos os repositories devem aceitar uma instância `db` (para suportar transações passadas pela camada de service) e mapear explicitamente `snake_case` -> `camelCase`.

5. **Provider de inicialização (`src/providers/DatabaseProvider.tsx`)**
   - Executar abertura do banco, migrations e seed uma única vez no boot do app.
   - Expor estado `isReady`, `error` e função `retry()`.
   - Integrar no `src/app/_layout.tsx` exibindo estado de carregamento e tela de erro amigável com botão "Tentar novamente" caso a inicialização falhe.

6. **Testes**
   - Criar testes unitários para o runner de migrations, mapeadores de linha e queries parametrizadas do `expenseRepository` (garantindo ausência de SQL injection e uso correto de intervalo `>= startDate AND < endDateExclusive`).

## Critérios de pronto

- Zero imports de `expo-sqlite` fora de `src/database/`.
- `npx tsc --noEmit` e `npm test` passam sem erros.
- `docs/PROGRESS.md` atualizado.
- Commits limpos na branch `feature/sqlite-layer`. Não fazer merge em `develop` automaticamente.
