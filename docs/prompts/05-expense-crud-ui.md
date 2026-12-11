# Prompt 05 — Telas de Cadastro, Detalhes/Edição e Gestão de Gastos Fixos

## Objetivo

Implementar os fluxos completos de criação, visualização, edição e exclusão de gastos (`/expenses/add`, `/expenses/[id]`) e o gerenciamento de regras recorrentes (`/fixed-expenses`).

## Branch e Git Flow

- Crie a branch `feature/expense-crud-ui` a partir de `develop`.
- Siga `AGENTS.md` e `docs/PROJECT_SPEC.md`.

## Tarefas

1. **Componente de entrada monetária e data (`src/components/expenses/`)**
   - `CurrencyInput`: input amigável para valores em reais que converte de forma segura para `amountCents` (inteiro), exibindo formatação `R$` sem bugs de ponto flutuante.
   - `DateInput`: campo para seleção/entrada de data exibindo `DD/MM/YYYY` ao usuário e entregando `YYYY-MM-DD` validado ao formulário.

2. **Tela `/expenses/add` (`src/app/expenses/add.tsx`)**
   - Seletor no topo: `Variável` | `Fixo`.
   - **Modo Variável:**
     - Título (obrigatório).
     - Valor (`CurrencyInput`, `> 0`).
     - Categoria (apenas categorias `VARIABLE`).
     - Data (padrão: hoje, ou primeiro dia do mês que estava aberto no dashboard se passado via parâmetro de rota).
   - **Modo Fixo:**
     - Seleção de Serviço (catálogo + "Outro serviço").
     - Se serviço do catálogo: seleção de Plano filtrada pelo serviço, preenchendo automaticamente o valor sugerido no `CurrencyInput` (permitindo ajuste manual pelo usuário) e exibindo a Categoria do sistema em modo somente leitura.
     - Se "Outro serviço": exibir campo de título personalizado e permitir escolher entre `Assinaturas` ou `Contas de consumo`.
     - Data de início (`start_date`).
   - Exibir erros de validação campo a campo retornados pela camada de service/validação.
   - Desabilitar botão durante envio (loading state), exibir feedback em caso de erro e retornar ao dashboard após salvar com sucesso.

3. **Tela `/expenses/[id]` (`src/app/expenses/[id].tsx`)**
   - Carregar o gasto via `getExpenseById(id)` com estados de loading, não encontrado e erro.
   - Permitir editar título, valor, categoria (quando `VARIABLE`) e data.
   - Para gasto `FIXED`:
     - Exibir aviso claro de que a edição afeta somente a ocorrência deste mês e não altera meses anteriores.
     - Incluir link/botão "Gerenciar assinatura recorrente" apontando para `/fixed-expenses`.
   - Botão "Excluir gasto" com `ConfirmDialog` antes de executar `deleteExpense(id)`.
   - Após salvar ou excluir, retornar ao dashboard refletindo a alteração imediatamente.

4. **Tela `/fixed-expenses` (`src/app/fixed-expenses.tsx`)**
   - Listar todas as regras recorrentes (separando ou sinalizando `Ativas` e `Inativas`).
   - Exibir serviço, plano, categoria, valor mensal atual e data de início.
   - Permitir pausar/reativar cada gasto fixo com confirmação simples.
   - Permitir editar plano e valor de um gasto fixo existente (modal ou formulário inline), informando explicitamente que meses anteriores não serão alterados, com opção de aplicar ou não ao mês atual.

5. **Configuração de navegação (`src/app/_layout.tsx`)**
   - Configurar títulos em português e transições limpas no `Stack` do Expo Router para `/`, `/expenses/add`, `/expenses/[id]` e `/fixed-expenses`.

## Critérios de pronto

- Todos os formulários validam antes de persistir e exibem mensagens amigáveis.
- Exclusões exigem confirmação e usam transações via service.
- Zero SQL ou lógica de domínio pesada dentro dos componentes React.
- `npx tsc --noEmit` e `npm test` passam sem erros.
- `docs/PROGRESS.md` atualizado.
- Commits organizados na branch `feature/expense-crud-ui`. Não fazer merge em `develop` automaticamente.
