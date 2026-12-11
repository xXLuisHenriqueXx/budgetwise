# Prompt 04 — UI Base, Hooks, Dashboard Mensal, Gráficos e Filtros

## Objetivo

Construir a biblioteca de componentes base acessíveis, os hooks de integração com os services e a tela principal do Dashboard (`/`) com navegação mensal, resumo, gráficos e filtros combináveis.

## Branch e Git Flow

- Crie a branch `feature/dashboard-filters` a partir de `develop`.
- Siga `AGENTS.md` e `docs/PROJECT_SPEC.md`.

## Tarefas

1. **Escolha e validação da biblioteca de gráficos**
   - Antes de instalar, verifique a compatibilidade com a versão atual do Expo SDK registrada em `docs/PROGRESS.md` (preferindo solução leve e compatível com Expo Go / New Architecture, como `react-native-svg` + componentes de gráfico bem tipados ou `react-native-gifted-charts`).
   - Instale usando `npx expo install` quando houver dependência nativa (`react-native-svg`, etc.) e registre a escolha no Log de Decisões Técnicas em `docs/PROGRESS.md`.

2. **Design tokens e componentes base (`src/components/ui/`)**
   - Criar paleta neutra e acessível (`src/theme/tokens.ts`) com bom contraste e cores distintas para categorias e para `Fixos` vs `Variáveis`.
   - Criar componentes reutilizáveis: `Button`, `Card`, `Input`, `Chip`, `EmptyState`, `ErrorState`, `LoadingState`, `ConfirmDialog`.
   - Garantir `accessibilityRole`, `accessibilityLabel`, área mínima de toque (`>= 44x44`) e legendas/valores textuais para não depender somente de cor.

3. **Hooks (`src/hooks/`)**
   - `useMonth.ts`: controla `yearMonth` atual e ações `goToPreviousMonth`, `goToNextMonth`, `goToCurrentMonth`.
   - `useExpenseFilters.ts`: controla `search`, `categoryId`, `type` (`ALL | FIXED | VARIABLE`), `hasActiveFilters` e `resetFilters`.
   - `useCategories.ts`: carrega categorias do SQLite via service.
   - `useExpenses.ts`: conecta `yearMonth` e `filters` aos services `getMonthlyExpenses` e `getMonthlySummary`, retornando `expenses`, `summary`, `isLoading`, `error` e `refresh`. Deve recarregar ao voltar o foco para a tela (`useFocusEffect`).
   - Não duplicar listas de gastos em estado global.

4. **Componentes do Dashboard (`src/components/dashboard/`, `src/components/charts/`, `src/components/expenses/`)**
   - `MonthSelector`: `← Mês anterior | Mês atual | Próximo mês →` com botão acessível para voltar ao mês corrente quando estiver em outro mês.
   - `MonthlySummaryCard`: exibe total gasto (`formatCurrency`) e badge sutil comparando com o mês anterior quando houver base de comparação.
   - `CategoryBreakdownChart`: gráfico por categoria usando apenas o mês selecionado, acompanhado de legenda com nome da categoria, valor em R$ e percentual.
   - `ExpenseTypeChart`: gráfico comparando `Fixos` vs `Variáveis` com valores e percentuais.
   - `ExpenseFiltersBar`: busca textual com debounce curto (250ms), filtro de tipo (`Todos`, `Fixos`, `Variáveis`) e lista horizontal de chips de categoria + botão "Limpar filtros".
   - `ExpenseListItem`: exibe título, categoria, badge visual de tipo (`Fixo` / `Variável`), data formatada (`DD/MM/YYYY`) e valor em `R$`.

5. **Tela `/` (`src/app/index.tsx`)**
   - Integrar todos os blocos em layout responsivo com `FlatList` (usando `ListHeaderComponent` para resumo/gráficos/filtros, evitando `ScrollView` envolvendo `FlatList`).
   - Tratar dois estados vazios distintos:
     - Mês sem nenhum gasto (mensagem convidando a registrar o primeiro gasto).
     - Mês com gastos, mas nenhum item correspondente aos filtros ativos (com botão "Limpar filtros").
   - Incluir botão de destaque para `/expenses/add` e acesso rápido no topo para `/fixed-expenses`.
   - Garantir que `src/app/index.tsx` não contenha nenhuma query SQL nem lógica de cálculo financeiro.

## Critérios de pronto

- Zero imports de `expo-sqlite` ou `src/database` em `src/app/` e `src/components/`.
- `npx tsc --noEmit` e `npm test` passam sem erros.
- App carrega o dashboard sem erros de runtime/Metro.
- `docs/PROGRESS.md` atualizado.
- Commits organizados na branch `feature/dashboard-filters`. Não fazer merge em `develop` automaticamente.
