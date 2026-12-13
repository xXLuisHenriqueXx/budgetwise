# AGENTS.md — BudgetWise

## Contexto

BudgetWise é um aplicativo mobile offline-first de organização financeira pessoal construído com Expo, React Native, TypeScript, Expo Router e `expo-sqlite`.
Leia sempre `docs/PROJECT_SPEC.md` (fonte da verdade de produto) e `docs/PROGRESS.md` (estado atual do desenvolvimento) antes de iniciar qualquer tarefa.

## Regras Arquiteturais Inegociáveis

1. **Fluxo de camadas**: `UI (src/app, src/components)` -> `Hooks (src/hooks)` -> `Services/Use Cases (src/services)` -> `Repositories (src/database/repositories)` -> `SQLite (src/database/client.ts)`.
2. **Zero SQL em UI**: componentes React e telas do Expo Router nunca importam `expo-sqlite` nem executam queries diretamente.
3. **Dinheiro como inteiro**: armazenar valores sempre em centavos (`amount_cents` no banco, `amountCents: number` em TypeScript). Nunca usar float para cálculo ou persistência monetária. Formatar apenas na camada de UI via `formatCurrency()`.
4. **Datas de negócio**: armazenar como string `YYYY-MM-DD` (e `YYYY-MM` para mês de referência quando aplicável). Não depender de `new Date()` sem controle de fuso horário.
5. **SQLite como fonte de verdade**: não duplicar dados persistentes em stores globais nem persistir totais derivados (`monthly_total`); agregações devem vir de queries SQL (`SUM`, `GROUP BY`).
6. **Integridade do banco**: ativar `PRAGMA foreign_keys = ON` e `PRAGMA journal_mode = WAL` na inicialização; usar migrations versionadas (`PRAGMA user_version`) e transações atômicas em operações multi-tabela.
7. **Sem erros silenciosos**: nunca usar blocos `catch {}` vazios; propagar ou tratar erros com feedback amigável na UI.
8. **Escopo estrito da V1**: não adicionar backend, login, cloud sync, receitas, cartões ou parcelas.
9. **Tipagem estrita**: evitar `any`, centralizar enums/constantes de domínio e padronizar `ExpenseType` como `'FIXED' | 'VARIABLE'`.

## Regras de Git Flow e Commits

- Nunca commitar diretamente em `main` ou `dev`.
- Criar sempre uma branch a partir de `dev` (`chore/*`, `feature/*`, `fix/*`, `release/*`).
- Usar **Conventional Commits** em inglês ou português consistente (ex.: `feat(database): add initial sqlite migrations`, `chore(deps): upgrade expo sdk and dependencies`).
- Fazer commits pequenos e lógicos por subetapa, sem misturar refatoração com feature nova.
- Só fazer merge em `dev` após o usuário revisar ou aprovar explicitamente, salvo instrução direta no prompt.
- Exceção controlada (etapa 05e): permitidas notificações **locais agendadas** via `expo-notifications` para lembretes de vencimento, operando offline sem push remoto ou servidor.

## Checklist Obrigatório ao Finalizar Cada Tarefa

1. Executar `npx tsc --noEmit` sem erros.
2. Executar lint e testes configurados (`npm test` / `npm run lint`, se existentes).
3. Atualizar `docs/PROGRESS.md` registrando o que foi concluído, decisões técnicas tomadas e próximos passos.
4. Listar no resumo final: branch criada, commits feitos, arquivos alterados e eventuais pendências.
