# Progresso — BudgetWise V1

## Status Geral

- **Versão alvo:** v1.0.0
- **Expo SDK atual:** `58.1.2` (React Native `0.88.2`, React `19.3.0`, Expo Router `58.0.35`, `expo-sqlite` `58.0.18`, `expo-crypto` `58.0.9`, `expo-file-system` `58.0.17`, `expo-sharing` `58.0.24`, `expo-document-picker` `58.0.5`, `expo-haptics` `58.0.8`, TypeScript `6.0.3`)
- **Branch atual:** `feature/ui-ux-polish` (baseada em `dev`)

## Checklist de Fases

- [x] 00 — Auditoria do repositório, setup Git Flow e atualização do Expo/pacotes
- [x] 01 — Estrutura `src/`, domínio, utilitários e testes unitários
- [x] 02 — Camada SQLite, migrations, índices, seed e repositories
- [x] 03 — Services/Use Cases, validações, transações e geração de gastos fixos
- [x] 04 — UI base, hooks, dashboard mensal, gráficos e filtros
- [x] 05 — Telas de cadastro (`/expenses/add`), detalhes/edição (`/expenses/[id]`) e gestão de fixos
- [x] 05b — Melhorias V1: backup/restauração JSON, exportação CSV, badge comparativo e duplicar gasto
- [x] 05c — Polimento de UX diário: atalhos "Mais usados", lista por dia com ordenação/período, modo privacidade, calculadora no valor, média diária, observações, teto mensal e tema escuro
- [x] 05d — Polimento visual e UX mobile-first (referências Mobbin + fundamentos UI/UX + revisão Unslop)
- [ ] 06 — QA dos critérios de aceite, polimento e release `v1.0.0`

## Log de Decisões Técnicas

- **Etapa 00 — Expo SDK e dependências:** Atualização de `expo` `~57.0.17` → `~58.1.2` (salto de 1 versão principal), alinhamento completo via `expo install --fix` (`react-native 0.88.2`, `react 19.3.0`, `expo-router ~58.0.35`, `expo-sqlite ~58.0.18`, `react-native-reanimated 4.7.1`, `react-native-worklets 0.13.0`) e instalação de `expo-crypto ~58.0.9` para geração local de UUIDs.
- **Etapa 00 — Gerenciador de pacotes:** Padronizado uso de `pnpm` (v12.21.0) com `pnpm-lock.yaml` e `pnpm-workspace.yaml` (`allowBuilds: { '@parcel/watcher': false }`).
- **Etapa 00 — Tooling e Metro:** Configurados scripts `typecheck` (`tsc --noEmit`), `lint` (`expo lint` com `eslint.config.js` flat + `eslint@^9` compatível com `eslint-config-expo@~58.0.4`) e `test` (`jest --passWithNoTests` com preset `jest-expo`). Adicionado `.wasm` em `config.resolver.assetExts` no `metro.config.js` para suportar `expo-sqlite` no bundle web.
- **Etapa 00 — Git Flow:** Repositório utiliza `dev` (ativa, `origin/dev`) e `master`.
- **Etapa 01 — Domínio e contratos:** Criada camada pura `src/domain/` (`constants/expense.ts`, `types/index.ts`, `entities/index.ts`) com tipagem estrita (`ExpenseType = 'FIXED' | 'VARIABLE'`, `CategoryType = 'VARIABLE' | 'SYSTEM'`, entidades alinhadas à Seção 5 de `docs/PROJECT_SPEC.md`).
- **Etapa 01 — Utilitários puros:**
  - `src/utils/currency.ts`: formatação e parsing 100% textual/inteiro em centavos (sem divisão float nem `parseFloat`), garantindo determinismo entre Node, Jest e Hermes.
  - `src/utils/dates.ts`: aritmética pura de calendário gregoriano (`YYYY-MM` / `YYYY-MM-DD`, bissextos, virada de ano, intervalo fechado-aberto `[startDate, endDateExclusive)` e ajuste de dia 31 para meses curtos) sem dependência de fuso horário.
  - `src/utils/calculations.ts` e `src/utils/id.ts`: percentuais/variação mensal inteira e geração local de UUID via `expo-crypto`.
- **Etapa 01 — Testes e limpeza:** Substituído `README.md` boilerplate do template Expo, configurado `moduleNameMapper` (`@/* -> src/*`) no Jest e `"types": ["jest"]` no `tsconfig.json` (exigido pelo TypeScript 6.0).
- **Etapa 02 — Camada SQLite e Schema:**
  - `src/database/client.ts`: singleton `openDatabaseAsync('budgetwise.db')` configurando `PRAGMA journal_mode = WAL;` e `PRAGMA foreign_keys = ON;`, com helper `runInTransaction()` usando `withExclusiveTransactionAsync` no nativo e fallback para `withTransactionAsync` na web.
  - `src/database/migrations/`: runner versionado via `PRAGMA user_version` rodando cada migration em transação atômica; `001_initial_schema.ts` cria as 6 tabelas (`categories`, `services`, `plans`, `fixed_expenses`, `expenses`, `fixed_expense_skips`), constraints `CHECK`/`FK`/`UNIQUE` e todos os índices obrigatórios (incluindo índice único parcial `uq_expenses_fixed_month`).
  - `src/database/seed/index.ts`: seed idempotente (`INSERT OR IGNORE`) com IDs determinísticos para as 8 categorias iniciais, 10 serviços de streaming + `Outro serviço` (`is_custom = 1`) e 24 planos iniciais em centavos inteiros.
  - `src/database/repositories/`: `categoryRepository`, `catalogRepository`, `fixedExpenseRepository`, `expenseRepository` (consultas parametrizadas `?`, intervalo fechado-aberto `>= startDate AND < endDateExclusive`, agregações `SUM`/`GROUP BY`, controle de `fixed_expense_skips`) e mapeadores explícitos `snake_case` -> `camelCase`.
  - `src/providers/DatabaseProvider.tsx`: bootstrap único integrado ao `src/app/_layout.tsx` com estados de loading, erro amigável e `retry()`. Removidos os protótipos legados (`expense.repository.ts`, `useExpenses.ts`, `getMonthRange.ts`), garantindo zero imports de `expo-sqlite` fora de `src/database/`.
- **Etapa 03 — Services, Validações e Motor de Recorrência:**
  - `src/services/errors.ts` e `src/services/validation.ts`: classes `AppError`, `ValidationError` (com mapa `fieldErrors` para UI) e `NotFoundError`, além de validação prévia de título, centavos inteiros positivos, datas ISO válidas e meses `YYYY-MM`.
  - `src/services/fixed-expenses/index.ts`: `syncFixedExpensesForMonth` 100% idempotente, `createFixedExpense` em transação única (criando regra + materializando mês de início e mês corrente quando aplicável), `updateFixedExpense` preservando histórico de meses passados (com opção `applyToCurrentMonth`), `toggleFixedExpenseStatus` (pausa com `endDate` preservando histórico e reativação limpando `endDate`) e `listFixedExpenses`.
  - `src/services/expenses/index.ts` e `src/services/catalog/index.ts`: `createVariableExpense`, `updateExpense`, `deleteExpense` (registrando skip em `fixed_expense_skips` dentro de transação para ocorrências fixas), `getExpenseById`, `getMonthlyExpenses`, `getMonthlySummary` e listagens de catálogo/categorias — sem acoplamento a React/UI.
  - Testes unitários de integração com SQLite real em memória (`node:sqlite` via `src/database/testing/createTestDatabase.ts`).
- **Etapa 04 — Biblioteca de Gráficos, UI Base, Hooks e Dashboard:**
  - **Biblioteca de gráficos escolhida:** `react-native-svg` (`15.16.0`, já instalada e oficialmente alinhada ao Expo SDK 58 / React 19.3 / RN 0.88 New Architecture) com componentes próprios bem tipados (`CategoryBreakdownChart` em donut SVG + legenda textual e `ExpenseTypeChart` em barra empilhada SVG + cards com ícone/valor/%), evitando dependências pesadas ou incompatíveis com Expo Go / React Compiler.
  - **Design tokens e UI base:** `src/theme/tokens.ts` e `src/components/ui/` (`Button`, `Card`, `Input`, `Chip`, `EmptyState`, `ErrorState`, `LoadingState`, `ConfirmDialog`) com `accessibilityRole`, `accessibilityLabel` e alvos de toque `>= 44x44`.
  - **Hooks e Dashboard:** `useMonth`, `useExpenseFilters` (debounce de 250ms), `useCategories` e `useExpenses` (recarregamento via `useFocusEffect`, chamadas sequenciais para evitar contenção de transação SQLite e proteção contra race conditions). Tela `/` em `FlatList` única com `ListHeaderComponent` memoizado, estados vazios distintos (mês vazio vs filtro sem resultado), botão de destaque para `/expenses/add` e atalho para `/fixed-expenses`. Removidos protótipos obsoletos (`GeneralInfo.tsx`, `AppTabs.tsx`, `getGreetings.ts`).
- **Etapa 05 — Fluxos de Cadastro, Edição/Exclusão e Gestão de Gastos Fixos:**
  - `src/components/expenses/`: `CurrencyInput` (máscara `R$` baseada 100% em dígitos inteiros sem float), `DateInput` (máscara `DD/MM/AAAA` com validação de calendário real entregando `YYYY-MM-DD` + atalho "Hoje") e `inputMasks.ts` com 6 testes unitários dedicados.
  - `src/hooks/`: adicionados `useCatalog`, `useCreateExpense`, `useExpenseDetail` e `useFixedExpenses` mantendo fluxo estrito `UI -> Hooks -> Services`.
  - Telas implementadas: `/expenses/add` (modos Variável e Fixo com catálogo + "Outro serviço", preenchimento automático do preço do plano e categoria somente leitura), `/expenses/[id]` (edição com aviso explícito e atalho para `/fixed-expenses` quando fixo + exclusão com `ConfirmDialog`) e `/fixed-expenses` (seções Ativas/Inativas, edição de plano/valor sem alterar histórico passado com toggle `applyToCurrentMonth`, e pausar/reativar com `ConfirmDialog`).
  - `src/app/_layout.tsx`: `Stack` configurado com títulos em português e transições limpas para `/`, `/expenses/add`, `/expenses/[id]` e `/fixed-expenses`.
- **Etapa 05b — Melhorias V1 (Backup JSON/CSV, Comparativo Mensal e Duplicar Gasto):**
  - Dependências instaladas via `expo install`: `expo-file-system ~58.0.17` (usando API moderna não depreciada `File` e `Paths.cache`), `expo-sharing ~58.0.24` e `expo-document-picker ~58.0.5`.
  - Backup e exportação: `src/utils/csv.ts` (BOM UTF-8 + `;` + escape RFC 4180 para Excel pt-BR), `src/database/repositories/backupRepository.ts` (exportação/restauração das 6 tabelas respeitando ordem de FKs), `src/services/backup/index.ts` (validação estrita prévia + restauração em transação atômica com rollback automático), `src/hooks/useBackup.ts` e tela `/backup` acessível pelo header do Dashboard com `ConfirmDialog` antes de sobrescrever dados locais e tratamento de `Sharing.isAvailableAsync() === false`.
  - Badge comparativo mensal: `src/utils/comparison.ts` + `MonthlySummaryCard.tsx` exibindo o mês anterior explicitamente (`+8% em relação a julho`, `-12% em relação a dez/2025`), texto neutro quando mês anterior é zero (`Sem gastos em <mês>`), omissão quando ambos são zero e `"Mesmo valor que <mês>"` em empate.
  - Duplicar gasto: atalho acessível "Duplicar gasto" em `ExpenseListItem` (gastos `VARIABLE`) e `/expenses/[id]`, pré-preenchendo `/expenses/add` com data de hoje (`getTodayIsoDate()`) para revisão e salvamento explícito.
- **Etapa 05c — Polimento de UX Diário, Preferências e Migration 002:**
  - Migration `002_notes_and_settings.ts` (`PRAGMA user_version = 2`): adicionada coluna `notes TEXT` em `expenses` e tabela `app_settings` (`monthly_budget_limit_cents`, `privacy_mode`, `theme_preference`) com `settingsRepository.ts` e `settingsService.ts`.
  - Backup v2 + retrocompatibilidade v1: `exportFullBackupJson()` exporta `schemaVersion: 2` incluindo `notes` e `appSettings`; `importFullBackupJson()` aceita tanto `schemaVersion: 1` (preenchendo `notes = null` e preservando `app_settings` locais) quanto `schemaVersion: 2` em transação atômica. CSV atualizado com coluna `Observacoes`.
  - Utilitários inteiros puros: `currencyCalculator.ts` (`+`, `-`, `÷2` exclusivamente em centavos inteiros), `calculateDailyAverageCents`, `calculateBudgetProgress`, `formatExpenseSectionDate`, `getSubPeriodRangeWithinMonth` e `groupExpensesByDate`.
  - Tema Claro/Escuro/Sistema: paletas WCAG AA `lightTheme` e `darkTheme` em `src/theme/tokens.ts`, `userInterfaceStyle: "automatic"` em `app.json`, `PreferencesProvider` (tema, modo privacidade com `maskCurrency`, teto mensal) e tela `/settings` com aparência, teto mensal, privacidade e ações de backup integradas.
  - UX diária no Dashboard e formulários: `SectionList` agrupada por dia (`Hoje`/`Ontem`/`DD/MM`) com subtotal diário (ou seção única em `Maior valor`), busca em `title` + `notes`, filtros de período rápido (`Mês todo`/`7 dias`/`Hoje`) e ordenação, barra de progresso do teto + média diária no `MonthlySummaryCard`, atalhos "Mais usados" (`getFrequentVariableExpenses`), calculadora compacta no `CurrencyInput` e campo opcional de observação (`0/200`).
- **Etapa 05d — Polimento Visual e UX Mobile-First (Fundamentos RN + Auditoria Unslop):**
  - **Direção visual e tokens (`src/theme/tokens.ts`):** Sistema de raios consistentes (`RADII`: cards `20`, internos `12`, controles `14`, pílulas `999`), elevação sutil restrita ao modo claro (`LIGHT_CARD_SHADOW`), hairlines suaves (`border` em 9% de opacidade), `TABULAR_NUMS_STYLE` (`fontVariant: ['tabular-nums']`) aplicado em todos os valores monetários e percentuais, e `DatabaseProvider` respeitando o tema do sistema já na tela de boot.
  - **Feedback tátil e micro-interações nativas:** Instalado `expo-haptics ~58.0.8` via `expo install` e criado utilitário seguro `src/utils/haptics.ts` (com fallback silencioso em ambientes sem suporte e testes dedicados em `src/utils/__tests__/haptics.test.ts`). Integrado em troca de mês, modo privacidade, filtros, atalhos "Mais usados", operadores da calculadora, salvamento e confirmações destrutivas, somado a feedback nativo de escala/opacidade e borda de foco nos inputs.
  - **Hierarquia do Dashboard (`/`):** Cabeçalho mais calmo sem subtítulo genérico, alvos de toque `>= 44–48px` em todos os botões e setas do `MonthSelector`, resumo mensal com `tabular-nums` e barra de limite sem borda vermelha pesada, `ExpenseTypeChart` sem cards aninhados redundantes e `ExpenseFiltersBar` recolhível sob o botão compacto `Filtros` com contador de ativos mantendo a busca sempre visível.
  - **Formulários e telas secundárias:** Valor em destaque (`CurrencyInput size="hero"`) no topo de `/expenses/add` e `/expenses/[id]`, `KeyboardAvoidingView` com botão principal de salvar acessível acima do teclado, área de exclusão visualmente separada com variante `destructiveSoft` + ícone `Trash` em `/expenses/[id]`, modal de edição de assinaturas com `KeyboardAvoidingView` e linguagem natural sem jargões técnicos em `/fixed-expenses`, `/settings` e `/backup` ("Dia a dia", "Guardar cópia de segurança", "Planilha do mês (Excel)", "Restaurar cópia salva").
  - **Auditoria final Unslop e integridade:** Removidos rótulos `uppercase tracking-wide` nos cabeçalhos de seção, bordas neon em banners/cards de erro e textos técnicos; zero alterações em migrations, repositories, serviços ou regras de negócio (`expo-doctor` 20/20, `tsc --noEmit` limpo, ESLint 0 erros/warnings, Jest 20/20 suites / 122 testes).
- **Pendências / Próximos passos:**
  - Revisar e fazer merge de `feature/ui-ux-polish` em `dev`.
  - Executar `pnpm run prebuild` antes de gerar novo build nativo Android (pasta local `android/` ignorada pelo git foi gerada ainda no SDK 57).
  - Iniciar Etapa 06 (`release/v1.0.0`) para QA completo dos critérios de aceite da V1 e preparação da release.
