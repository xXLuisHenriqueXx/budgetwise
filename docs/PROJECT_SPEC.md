# BudgetWise — Especificação do Projeto (V1)

## 1. Visão geral

**BudgetWise** é um aplicativo mobile offline-first para controle e organização de gastos mensais pessoais.

Objetivos da V1:

- registrar gastos de forma rápida;
- organizar gastos por categorias;
- diferenciar gastos fixos e variáveis;
- acompanhar o total gasto em um mês de referência e navegar entre meses;
- visualizar a distribuição dos gastos em gráficos (por categoria e por tipo);
- filtrar e consultar gastos com filtros combináveis;
- editar e excluir gastos preservando a integridade do histórico;
- funcionar integralmente **offline**, persistindo dados localmente com SQLite via `expo-sqlite`.

### Fora do escopo da V1

Não implementar nesta versão:

- backend, login/autenticação, conta de usuário, sincronização em nuvem ou cloud backup;
- compartilhamento de dados ou notificações push/locais;
- integração bancária ou importação de extratos;
- investimentos, cartão de crédito, parcelas, receitas/salário, múltiplas contas bancárias ou metas financeiras avançadas.

---

## 2. Requisitos funcionais

### 2.1. Gastos fixos (recorrentes)

O usuário pode cadastrar serviços recorrentes a partir de um catálogo local estruturado (`services` -> `plans`) ou usando um serviço personalizado.

Serviços iniciais no catálogo:

- Netflix
- Amazon Prime
- Spotify
- YouTube Premium
- HBO Max
- Disney+
- Globoplay
- Apple TV+
- Paramount+
- Crunchyroll
- Outro serviço (personalizado — permite informar título livre na categoria `Assinaturas` ou `Contas de consumo`)

Regras de gasto fixo:

- Possui serviço, plano (quando aplicável ao catálogo), valor em centavos, categoria (definida automaticamente pelo sistema para itens do catálogo), data de início (`start_date`), data de encerramento opcional (`end_date`) e status (`active`).
- **Separação obrigatória:** `fixed_expenses` armazena a regra recorrente; `expenses` armazena cada ocorrência mensal efetivamente contabilizada com snapshot de título e valor (`amount_cents`).
- Alterar o preço de um plano ou de uma regra recorrente **não modifica ocorrências de meses anteriores**.
- Ao abrir um mês de referência, o app materializa automaticamente e de forma idempotente as ocorrências pendentes dos gastos fixos ativos naquele período.
- Se o usuário excluir manualmente a ocorrência de um gasto fixo em um mês específico, ela é registrada em `fixed_expense_skips` para não ser recriada ao reabrir o mesmo mês.

### 2.2. Gastos variáveis

Registros pontuais realizados ao longo do mês (ex.: supermercado, alimentação, transporte, lazer, contas de consumo).

Campos obrigatórios:

- título (mínimo 1 caractere após `trim`);
- valor em centavos (`> 0`);
- categoria (selecionável entre categorias do tipo `VARIABLE`);
- data de referência (`YYYY-MM-DD`);
- tipo = `VARIABLE`.

### 2.3. Categorias iniciais

| Categoria         | Tipo       | Uso                                     |
| :---------------- | :--------- | :-------------------------------------- |
| Supermercado      | `VARIABLE` | Gastos variáveis                        |
| Alimentação       | `VARIABLE` | Gastos variáveis                        |
| Transporte        | `VARIABLE` | Gastos variáveis                        |
| Lazer             | `VARIABLE` | Gastos variáveis                        |
| Educação          | `VARIABLE` | Gastos variáveis                        |
| Contas de consumo | `VARIABLE` | Gastos variáveis (e fixo personalizado) |
| Assinaturas       | `SYSTEM`   | Serviços fixos de assinatura            |
| Streaming         | `SYSTEM`   | Serviços fixos de streaming             |

O usuário não pode associar uma categoria incompatível a um serviço fixo do catálogo.

---

## 3. Regras de domínio e dados

### 3.1. Identificadores

- IDs gerados localmente via `Crypto.randomUUID()` (`expo-crypto`), sem dependência de backend.

### 3.2. Valores monetários

- Armazenados exclusivamente como inteiros em centavos (`amount_cents` no SQLite, `amountCents: number` em TypeScript).
- Exemplo: `R$ 19,99` -> `1999`, `R$ 150,00` -> `15000`.
- Formatação em `R$` centralizada em `formatCurrency(amountCents)` apenas na camada de apresentação.

### 3.3. Datas e comportamento mensal

- Datas de negócio armazenadas como `YYYY-MM-DD`.
- Meses de referência representados como `YYYY-MM`.
- A tela inicial abre no mês atual e permite navegar para mês anterior e seguinte (`← Julho 2026 | Agosto 2026 | Setembro 2026 →`).
- Consultas mensais devem usar intervalo fechado-aberto para aproveitar índices SQLite:
  `expense_date >= '2026-08-01' AND expense_date < '2026-09-01'`.

### 3.4. Tipagem padronizada

- `ExpenseType`: `'FIXED' | 'VARIABLE'` (padronizado igualmente no SQLite e no TypeScript).
- `CategoryType`: `'VARIABLE' | 'SYSTEM'`.

---

## 4. Telas da V1

### `/` — Dashboard mensal

- Seletor de mês (`anterior` | `atual` | `próximo`).
- Card de resumo: total gasto no mês selecionado e comparativo percentual opcional com o mês anterior.
- Gráfico por categoria (somente gastos do mês selecionado).
- Gráfico por tipo (`Fixos` vs `Variáveis`).
- Filtros combináveis (busca textual por título, tipo e categoria) sem alterar dados persistidos.
- Lista de gastos do mês com acesso a detalhes/edição e estados de loading, vazio e erro.
- Botão principal para `/expenses/add` e atalho para `/fixed-expenses`.

### `/expenses/add` — Adicionar gasto

- Seletor de tipo (`Fixo` / `Variável`).
- Formulário dinâmico conforme tipo selecionado, com validação amigável antes de chamar os services.
- Para gasto fixo, ao escolher o serviço, o plano exibe as opções do catálogo com valor sugerido editável e a categoria é exibida em modo somente leitura.

### `/expenses/[id]` — Detalhes, edição e exclusão

- Visualização completa do gasto.
- Edição de título, valor, categoria (quando variável) e data.
- Quando for ocorrência de gasto fixo, informar claramente que a edição altera apenas o mês em questão e oferecer atalho para editar a regra recorrente em `/fixed-expenses`.
- Exclusão com confirmação explícita e atualização imediata do dashboard.

### `/fixed-expenses` — Gestão de gastos fixos

- Lista todas as regras recorrentes (ativas e inativas).
- Permite pausar/reativar (`active` + `end_date`) e alterar plano ou valor para meses seguintes sem alterar o histórico passado.

---

## 5. Modelo de dados (SQLite)

Pragmas obrigatórios na inicialização:

- `PRAGMA journal_mode = WAL;`
- `PRAGMA foreign_keys = ON;`

Versionamento do schema via `PRAGMA user_version` com migrations centralizadas.

### `categories`

- `id TEXT PRIMARY KEY`
- `name TEXT NOT NULL UNIQUE`
- `type TEXT NOT NULL CHECK (type IN ('VARIABLE', 'SYSTEM'))`
- `created_at TEXT NOT NULL`

### `services`

- `id TEXT PRIMARY KEY`
- `name TEXT NOT NULL UNIQUE`
- `category_id TEXT NOT NULL REFERENCES categories(id)`
- `is_custom INTEGER NOT NULL DEFAULT 0`
- `created_at TEXT NOT NULL`

### `plans`

- `id TEXT PRIMARY KEY`
- `service_id TEXT NOT NULL REFERENCES services(id) ON DELETE CASCADE`
- `name TEXT NOT NULL`
- `default_amount_cents INTEGER NOT NULL CHECK (default_amount_cents >= 0)`
- `created_at TEXT NOT NULL`
- `UNIQUE (service_id, name)`

### `fixed_expenses`

- `id TEXT PRIMARY KEY`
- `service_id TEXT NOT NULL REFERENCES services(id)`
- `plan_id TEXT REFERENCES plans(id)`
- `custom_title TEXT`
- `amount_cents INTEGER NOT NULL CHECK (amount_cents > 0)`
- `category_id TEXT NOT NULL REFERENCES categories(id)`
- `start_date TEXT NOT NULL` (`YYYY-MM-DD`)
- `end_date TEXT` (`YYYY-MM-DD` opcional ao desativar)
- `active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1))`
- `created_at TEXT NOT NULL`
- `updated_at TEXT NOT NULL`

### `expenses`

- `id TEXT PRIMARY KEY`
- `type TEXT NOT NULL CHECK (type IN ('FIXED', 'VARIABLE'))`
- `title TEXT NOT NULL`
- `amount_cents INTEGER NOT NULL CHECK (amount_cents > 0)`
- `category_id TEXT NOT NULL REFERENCES categories(id)`
- `expense_date TEXT NOT NULL` (`YYYY-MM-DD`)
- `billing_month TEXT` (`YYYY-MM`, preenchido para ocorrências fixas)
- `fixed_expense_id TEXT REFERENCES fixed_expenses(id) ON DELETE SET NULL`
- `created_at TEXT NOT NULL`
- `updated_at TEXT NOT NULL`

### `fixed_expense_skips`

- `id TEXT PRIMARY KEY`
- `fixed_expense_id TEXT NOT NULL REFERENCES fixed_expenses(id) ON DELETE CASCADE`
- `billing_month TEXT NOT NULL` (`YYYY-MM`)
- `created_at TEXT NOT NULL`
- `UNIQUE (fixed_expense_id, billing_month)`

### Índices obrigatórios

- `idx_expenses_expense_date ON expenses(expense_date)`
- `idx_expenses_category_id ON expenses(category_id)`
- `idx_expenses_type ON expenses(type)`
- `idx_expenses_fixed_expense_id ON expenses(fixed_expense_id)`
- `uq_expenses_fixed_month ON expenses(fixed_expense_id, billing_month) WHERE fixed_expense_id IS NOT NULL`

---

## 6. Arquitetura e stack

### Stack

- Expo SDK (versão estável atual validada na Etapa 00)
- React Native + TypeScript (strict)
- Expo Router
- `expo-sqlite` + `expo-crypto`

### Estrutura de pastas

```text
src/
├── app/
│   ├── _layout.tsx
│   ├── index.tsx
│   ├── fixed-expenses.tsx
│   └── expenses/
│       ├── add.tsx
│       └── [id].tsx
├── components/
│   ├── ui/
│   ├── expenses/
│   ├── charts/
│   └── dashboard/
├── database/
│   ├── client.ts
│   ├── migrations/
│   ├── repositories/
│   └── seed/
├── domain/
│   ├── entities/
│   ├── types/
│   └── constants/
├── services/
│   ├── validation.ts
│   ├── expenses/
│   └── fixed-expenses/
├── hooks/
├── utils/
└── providers/
```

### Camadas e princípios

1. Fluxo estrito: `UI -> Hooks -> Services -> Repositories -> SQLite`.
2. SQLite é a única fonte de verdade para dados persistentes; agregações (`SUM`, `GROUP BY`) executam no SQLite.
3. Operações multi-tabela usam transações atômicas.
4. Nenhum erro silenciado (`catch {}` proibido); UI exibe feedback claro.
5. Acessibilidade básica obrigatória: `accessibilityLabel`, área mínima de toque, contraste adequado e indicadores que não dependam exclusivamente de cor.

---

## 7. Critérios de aceite da V1

1. Criar gasto variável, salvar e vê-lo refletido imediatamente no total, gráficos e lista do mês correspondente.
2. Criar gasto fixo (serviço + plano), salvar e vê-lo materializado no mês correspondente e nos meses futuros ao navegar.
3. Alterar o valor/plano de um gasto fixo em `/fixed-expenses` sem alterar o valor já registrado em meses anteriores.
4. Excluir uma ocorrência de gasto fixo em um mês e confirmar que ela não reaparece ao sair e voltar para o mesmo mês.
5. Editar e excluir gastos variáveis com atualização imediata do dashboard.
6. Combinar filtros de busca textual, categoria e tipo sem mutar dados persistidos.
7. Reiniciar o app sem conexão com internet e confirmar persistência integral no SQLite.

---

## 8. Backlog pós-V1 (não implementar agora)

- Exportação/importação manual offline de backup (`.json`) e relatório mensal (`.csv`).
- Atalho "Duplicar gasto" na lista de despesas.
- Filtros de data por "Hoje", "Esta semana" e "Período personalizado".
