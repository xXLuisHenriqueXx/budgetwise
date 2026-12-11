# Prompt 05b — Melhorias V1: Backup JSON/CSV, Comparativo Mensal e Duplicar Gasto

## Objetivo

Adicionar três recursos offline de alto valor antes da release V1: backup/restauração em JSON e exportação mensal em CSV, refinamento do badge comparativo com o mês anterior e atalho para duplicar gastos variáveis.

## Branch e Git Flow

- Crie a branch `feature/v1-enhancements` a partir de `develop` (após o merge da etapa 05).
- Siga estritamente `AGENTS.md` e `docs/PROJECT_SPEC.md`.

## Tarefas

1. **Dependências oficiais via Expo**
   - Instale com `npx expo install`: `expo-file-system`, `expo-sharing` e `expo-document-picker`.
   - Verifique a versão instalada do `expo-file-system` e utilize a API não depreciada compatível com o SDK registrado em `docs/PROGRESS.md`.

2. **Camada de backup e exportação (`src/services/backup/` + `src/utils/csv.ts`)**
   - **Exportar backup completo (`.json`):**
     - Criar `exportFullBackupJson()` gerando payload versionado:
       `{ schemaVersion, exportedAt, appVersion, data: { categories, services, plans, fixedExpenses, expenses, fixedExpenseSkips } }`.
     - Salvar arquivo temporário `budgetwise-backup-YYYY-MM-DD.json` em cache e abrir compartilhamento nativo via `expo-sharing`.
   - **Restaurar backup (`.json`):**
     - Criar `importFullBackupJson(rawJson: string)` com validação estrita de estrutura, versão de schema, tipos (`amountCents` inteiro positivo, datas `YYYY-MM-DD`, enums válidos) antes de tocar no banco.
     - Executar a restauração em **uma única transação atômica** (`DELETE` na ordem segura de chaves estrangeiras + `INSERT` de todas as tabelas), garantindo rollback automático em caso de arquivo corrompido ou incompatível.
   - **Exportar mês atual (`.csv`):**
     - Criar `exportMonthlyExpensesCsv(yearMonth: YearMonth)` com BOM UTF-8 (`\uFEFF`), separador `;` (compatível com Excel pt-BR) e escape correto de aspas/quebras de linha.
     - Colunas: `Data;Titulo;Categoria;Tipo;Valor (R$)`.
     - Salvar como `budgetwise-YYYY-MM.csv` e compartilhar via `expo-sharing`.
   - **UI de Backup (`src/app/backup.tsx` ou modal dedicado acessível pelo header do Dashboard):**
     - Botões: "Exportar backup (.json)", "Exportar mês selecionado (.csv)" e "Restaurar backup (.json)".
     - Exigir `ConfirmDialog` explícito antes da restauração avisando que os dados locais atuais serão substituídos pelo arquivo selecionado.
     - Tratar caso `Sharing.isAvailableAsync()` retorne `false` e exibir feedback de sucesso/erro.

3. **Polimento do comparativo com o mês anterior**
   - Audite `getMonthlySummary` e `MonthlySummaryCard` implementados nas etapas 03 e 04.
   - Garanta que o badge abaixo do total exiba o nome do mês anterior explicitamente (ex.: `+8% em relação a julho` ou `-12% em relação a dez/2025` na virada de ano).
   - Use ícone direcional + texto claro (não depender apenas de cor) e trate casos de borda:
     - Mês anterior igual a `0` e atual maior que `0`: exibir texto neutro (`"Sem gastos em <mês anterior>"`) em vez de percentual infinito.
     - Ambos iguais a `0`: omitir o badge.
     - Variação `0%`: exibir `"Mesmo valor que <mês anterior>"`.

4. **Atalho "Duplicar gasto"**
   - Em `ExpenseListItem` (para gastos `VARIABLE`) e na tela `/expenses/[id]`, adicionar ação acessível "Duplicar" (`accessibilityLabel="Duplicar gasto"`).
   - Ao acionar, navegar para `/expenses/add` passando parâmetros pré-preenchidos (`duplicateFromId` ou `title`, `amountCents`, `categoryId`, `type=VARIABLE`) com a data preenchida como **hoje** (`getTodayIsoDate()`).
   - Em `/expenses/add`, carregar os dados pré-preenchidos permitindo ao usuário revisar/ajustar o valor e salvar com um toque, sem criar registros duplicados acidentalmente sem confirmação.

5. **Testes unitários**
   - Testar geração e escape de CSV (incluindo títulos com ponto e vírgula, aspas e acentos).
   - Testar validação do JSON de restauração (rejeitar JSON malformado, `amountCents` decimal/negativo ou versão incompatível).
   - Testar formatação do texto comparativo mensal nos casos de borda (mês anterior zero, virada de ano, aumento, queda e empate).

## Critérios de pronto

- Zero imports de `expo-sqlite` fora de `src/database/`.
- `npx tsc --noEmit` e `npm test` passam sem erros.
- `docs/PROGRESS.md` atualizado.
- Commits convencionais organizados na branch `feature/v1-enhancements`. Não fazer merge em `develop` automaticamente.
