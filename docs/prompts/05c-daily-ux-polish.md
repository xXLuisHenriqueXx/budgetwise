# Prompt 05c — Melhorias de Uso Diário (UX, Preferências e Migration 002)

## Objetivo

Reduzir o atrito no uso cotidiano do BudgetWise mantendo o funcionamento offline-first e a arquitetura em camadas: adicionar atalhos de gastos mais usados, lista agrupada por dia com subtotal/ordenação/período rápido, modo privacidade, cálculo rápido no campo de valor, média diária, observações opcionais (`notes`), teto mensal opcional e tema escuro (`Claro` | `Escuro` | `Sistema`).

## Branch e Git Flow

- Crie a branch `feature/daily-ux-polish` a partir de `dev` (após o merge da etapa `05b`).
- Siga estritamente `AGENTS.md` e `docs/PROJECT_SPEC.md`.
- Faça commits pequenos e lógicos por bloco (database -> utils/services -> providers/tema -> UI -> testes).

## Tarefas

### Bloco 1 — Banco de dados (Migration `002`) e atualização do Backup (`05b`)

1. **Migration `src/database/migrations/002_notes_and_settings.ts`**
   - Registrar a migration versão `2` no runner (`PRAGMA user_version`):
     - `ALTER TABLE expenses ADD COLUMN notes TEXT;`
     - Criar tabela de preferências locais:
       ```sql
       CREATE TABLE app_settings (
         key TEXT PRIMARY KEY,
         value TEXT NOT NULL,
         updated_at TEXT NOT NULL
       );
       ```
   - Chaves suportadas em `app_settings`:
     - `monthly_budget_limit_cents` (inteiro positivo serializado em string; ausente/removido quando desativado)
     - `privacy_mode` (`'true'` | `'false'`)
     - `theme_preference` (`'light'` | `'dark'` | `'system'`)
2. **Repositórios (`src/database/repositories/`)**
   - Criar `settingsRepository.ts` (`findAll`, `findByKey`, `upsert`, `deleteByKey`).
   - Atualizar `expenseRepository.ts` e entidades de domínio (`src/domain/entities/`):
     - Incluir `notes?: string | null` em `Expense`, `create`, `update` e mappers.
     - Atualizar `findByMonthWithFilters` para:
       - Buscar termo textual em `title` **e** em `COALESCE(notes, '')` (case-insensitive).
       - Suportar `period?: 'FULL_MONTH' | 'TODAY' | 'LAST_7_DAYS'` restringindo o intervalo de datas dentro do mês selecionado.
       - Suportar `sortBy?: 'DATE_DESC' | 'AMOUNT_DESC'` (ordenação no SQLite por `expense_date DESC, created_at DESC` ou `amount_cents DESC, expense_date DESC`).
     - Adicionar `findFrequentVariableExpenses(limit = 6)`:
       - Consultar gastos `VARIABLE` agrupados por `LOWER(TRIM(title))` e `category_id`, ordenados por `COUNT(*) DESC, MAX(expense_date) DESC`, retornando título mais recente, `categoryId`, contagem e `lastAmountCents` (valor da ocorrência mais recente daquele grupo).
3. **Compatibilidade com o Backup JSON/CSV da etapa `05b`**
   - Atualizar `exportFullBackupJson()` para incluir `notes` em `expenses`, incluir `appSettings` em `data` e incrementar `schemaVersion` para `2`.
   - Atualizar `importFullBackupJson()` para aceitar tanto `schemaVersion: 1` (preenchendo `notes = null` e preservando/inicializando `app_settings` com segurança) quanto `schemaVersion: 2` dentro da mesma transação atômica.
   - Atualizar `exportMonthlyExpensesCsv()` adicionando a coluna `Observacoes` no final, mantendo BOM UTF-8, separador `;` e escape de aspas/quebras de linha.

### Bloco 2 — Utilitários puros e Services (`src/utils/`, `src/services/`)

1. **Cálculos diários e teto (`src/utils/calculations.ts`)**
   - `calculateDailyAverageCents(totalCents: number, yearMonth: YearMonth, todayIsoDate: IsoDateString): number | null`:
     - Mês passado: `Math.round(totalCents / totalDaysInMonth)`.
     - Mês atual: `Math.round(totalCents / Math.max(1, currentDayOfMonth))`.
     - Mês futuro: retornar `null` (não exibir média).
   - `calculateBudgetProgress(totalCents: number, limitCents: number)`: retorna `{ percentage: number; remainingCents: number; exceededCents: number; isExceeded: boolean }`, tudo em centavos inteiros.
2. **Agrupamento diário e subperíodos (`src/utils/dates.ts`)**
   - `formatExpenseSectionDate(isoDate: IsoDateString, todayIsoDate: IsoDateString): string` -> retorna `"Hoje"`, `"Ontem"` ou `"DD/MM"` (ou `"DD/MM/YYYY"` se for de outro ano).
   - `getSubPeriodRangeWithinMonth(yearMonth: YearMonth, period: 'FULL_MONTH' | 'TODAY' | 'LAST_7_DAYS', todayIsoDate: IsoDateString)` -> devolve `{ startDate, endDateExclusive }` sem vazar para fora do mês selecionado.
   - Helper puro `groupExpensesByDate(expenses, todayIsoDate)` retornando seções `{ date, title, subtotalCents, data }` preservando a ordem recebida.
3. **Calculadora inteira em centavos (`src/utils/currencyCalculator.ts`)**
   - Implementar avaliação simples de expressões de soma/subtração (`+`, `-`) em valores monetários pt-BR (ex.: `"18,50 + 12,00"` -> `3050`, `"100,00 - 15,50"` -> `8450`) operando exclusivamente em centavos inteiros (sem ponto flutuante).
   - Implementar `divideCentsByTwo(amountCents: number): number` (`Math.round(amountCents / 2)`) para o atalho `÷2`.
   - Retornar erro de validação claro se o resultado final for `<= 0` ou expressão inválida.
4. **Services (`src/services/`)**
   - Criar `src/services/settings/settingsService.ts`: `getAppPreferences()`, `setMonthlyBudgetLimit(limitCents: number | null)`, `setPrivacyMode(enabled: boolean)`, `setThemePreference(theme: 'light' | 'dark' | 'system')`.
   - Atualizar `src/services/validation.ts`: validar `notes` (opcional, `trim()`, máximo 200 caracteres).
   - Atualizar `src/services/expenses/`:
     - Expor `getFrequentVariableExpenses(limit?: number)`.
     - Incluir `dailyAverageCents` no retorno de `getMonthlySummary(yearMonth)`.
     - Repassar `notes`, `period` e `sortBy` nos fluxos de criação, edição e listagem mensal.

### Bloco 3 — Tema Escuro, Modo Privacidade e Tela de Preferências

1. **Tokens de tema e Provider (`src/theme/tokens.ts`, `src/providers/PreferencesProvider.tsx`)**
   - Definir paletas completas `lightTheme` e `darkTheme` com contraste acessível (WCAG AA) para fundos, superfícies/cards, textos, bordas, chips, badges, alertas e gráficos.
   - Criar `PreferencesProvider` (carregado após `DatabaseProvider` em `src/app/_layout.tsx`) expondo:
     - `theme` (tokens resolvidos), `themePreference`, `setThemePreference`, `isDark`.
     - `isPrivacyMode`, `togglePrivacyMode`, e helper `maskCurrency(formatted: string)` (retorna `'R$ •••••'` quando ativo).
     - `monthlyBudgetLimitCents`, `setMonthlyBudgetLimit`.
   - Migrar os componentes e telas existentes para consumir as cores dinâmicas do tema ativo (sem cores hardcoded que quebrem legibilidade no modo escuro).
2. **Tela de Preferências (`src/app/settings.tsx`)**
   - Acessível pelo header do Dashboard (ícone de engrenagem com `accessibilityLabel="Preferências e backup"`).
   - Seções:
     - **Aparência:** seletor `Sistema` | `Claro` | `Escuro`.
     - **Teto mensal:** campo `CurrencyInput` para definir ou remover o limite mensal opcional (com feedback de salvamento).
     - **Privacidade:** switch para ocultar valores na tela inicial.
     - **Dados e Backup:** integrar ou oferecer acesso direto às ações da etapa `05b` (exportar JSON, exportar CSV do mês atual e restaurar JSON), mantendo a rota `/backup` funcionando caso já exista.

### Bloco 4 — Melhorias de UX no Dashboard (`/`) e Formulários (`/expenses/add`, `/expenses/[id]`)

1. **Dashboard (`src/app/index.tsx` e componentes)**
   - **Header:** adicionar botão de olho (Modo Privacidade) ao lado dos atalhos de Gastos Fixos e Preferências.
   - **`MonthlySummaryCard`:**
     - Respeitar `isPrivacyMode` no total, na média diária e nos valores do teto.
     - Exibir linha discreta com média diária (`Média: R$ XX,XX/dia`) quando `dailyAverageCents !== null`.
     - Quando houver `monthlyBudgetLimitCents > 0`, exibir barra de progresso com texto explícito (ex.: `72% do teto · restam R$ 504,00` ou `Teto excedido em R$ 120,00`) e cor + ícone sem depender apenas de cor.
   - **Gráficos (`CategoryBreakdownChart`, `ExpenseTypeChart`):** mascarar valores em reais nas legendas quando o modo privacidade estiver ligado (mantendo percentuais visíveis).
   - **`ExpenseFiltersBar`:**
     - Adicionar controle de ordenação (`Mais recentes` | `Maior valor`).
     - Adicionar chips de período rápido (`Mês todo` | `7 dias` | `Hoje`) visíveis/habilitados quando o mês selecionado for o mês atual (e resetados para `Mês todo` ao trocar de mês).
   - **Lista agrupada por dia:**
     - Quando `sortBy === 'DATE_DESC'`, usar `SectionList` com `ListHeaderComponent` (resumo, gráficos e filtros) e `renderSectionHeader` exibindo data amigável (`Hoje`, `Ontem`, `08/12`) à esquerda e subtotal do dia em `R$` (mascarado se privacidade ativa) à direita.
     - Quando `sortBy === 'AMOUNT_DESC'`, exibir em seção única ordenada do maior para o menor valor para manter consistência visual.
     - Exibir indicador discreto (ícone de nota ou preview truncado em 1 linha) no `ExpenseListItem` quando o gasto possuir `notes`.
2. **Formulário `/expenses/add` e `/expenses/[id]`**
   - **Atalhos "Mais usados" (em `/expenses/add`, modo `Variável`):**
     - Carregar até 6 itens via hook conectado a `getFrequentVariableExpenses()`.
     - Exibir faixa horizontal de chips acima do campo Título apenas quando houver histórico.
     - Ao tocar em um chip, preencher Título, Categoria e Valor (com a data preservada), com feedback visual sutil.
   - **Cálculo rápido no `CurrencyInput`:**
     - Adicionar barra compacta de operadores (`+`, `-`, `÷2`, `=`) junto ao campo de valor.
     - Permitir somar/subtrair parcelas (ex.: `19,90 + 12,50` -> `=`) ou dividir o valor atual por 2 (`÷2`), atualizando `amountCents` em inteiros sem bugs de cursor ou ponto flutuante.
   - **Campo de Observação (`notes`):**
     - Adicionar input opcional `"Observação (opcional)"` com contador discreto (`0/200`) tanto em `/expenses/add` quanto em `/expenses/[id]`.
3. **Navegação (`src/app/_layout.tsx`)**
   - Registrar `/settings` no `Stack` e aplicar cores do tema ativo no header do Expo Router e na `StatusBar`.

### Bloco 5 — Testes unitários

- Testar `currencyCalculator` (`+`, `-`, `÷2`, centavos, erros de expressão e resultado `<= 0`).
- Testar `calculateDailyAverageCents` (mês atual, passado, futuro, fevereiro bissexto) e `calculateBudgetProgress` (abaixo, exato e acima do teto).
- Testar `groupExpensesByDate`, `formatExpenseSectionDate` (`Hoje`/`Ontem`/`DD/MM`) e `getSubPeriodRangeWithinMonth`.
- Testar `settingsService`, busca textual incluindo `notes` e compatibilidade de importação JSON `schemaVersion` 1 e 2.

## Critérios de pronto

- Zero imports de `expo-sqlite` fora de `src/database/`.
- Zero cálculos monetários em float (incluindo calculadora rápida e média diária).
- Modo claro e modo escuro ambos legíveis em todas as telas.
- `npx expo-doctor`, `npx tsc --noEmit` e `npm test` passam sem erros.
- `docs/PROGRESS.md` atualizado.
- Commits convencionais organizados na branch `feature/daily-ux-polish`. Não fazer merge em `dev` automaticamente.
