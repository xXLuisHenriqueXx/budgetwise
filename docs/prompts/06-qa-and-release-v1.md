# Prompt 06 — Auditoria de Critérios de Aceite, QA e Release `v1.0.0`

## Objetivo

Validar todos os critérios de aceite da V1, auditar conformidade arquitetural, corrigir eventuais arestas e preparar a release oficial `v1.0.0` seguindo o Git Flow.

## Branch e Git Flow

- Crie a branch `release/v1.0.0` a partir de `develop` (após todas as features `01` a `05` estarem mergeadas em `develop`).
- Nenhuma nova feature fora do escopo da V1 deve ser adicionada nesta branch — apenas correções de bugs, ajustes de UX/acessibilidade, testes e metadados de versão.

## Tarefas

1. **Auditoria arquitetural automatizada**
   - Verifique no código inteiro:
     - Zero imports de `expo-sqlite` em `src/app/` e `src/components/`.
     - Zero blocos `catch {}` vazios.
     - Zero usos injustificados de `any`.
     - Zero valores monetários armazenados em float ou formatados manualmente fora de `formatCurrency`.
     - Zero persistência de totais derivados (`monthly_total`, etc.).
   - Corrija qualquer desvio encontrado.

2. **Verificação dos critérios de aceite e cenários de borda**
   - Valide via testes automatizados (unitários/integração) e checklist manual os cenários:
     1. Criar gasto variável e validar soma no total, gráfico por categoria, gráfico por tipo e lista.
     2. Criar gasto fixo (ex.: Netflix Premium), navegar para o mês seguinte e confirmar geração automática.
     3. Editar o valor do gasto fixo em `/fixed-expenses` e confirmar que o mês anterior manteve o valor antigo intacto.
     4. Excluir uma ocorrência fixa de um mês, navegar para outro mês e voltar — confirmar que a ocorrência não foi recriada.
     5. Navegar na virada de ano (`Dezembro -> Janeiro` e `Janeiro -> Dezembro`).
     6. Combinar busca textual + categoria + tipo e limpar filtros sem alterar o banco.
     7. Testar somas propensas a erro de ponto flutuante (ex.: `R$ 19,99 + R$ 0,01 + R$ 59,90 = R$ 79,90`).
     8. Confirmar funcionamento 100% offline e persistência após reinicialização.

3. **Preparação de versão e documentação**
   - Atualizar `version` para `"1.0.0"` em `package.json` e `app.json` (ou `app.config.*`).
   - Criar/atualizar `CHANGELOG.md` documentando a `v1.0.0` (Keep a Changelog).
   - Atualizar `README.md` com instruções claras de setup local, scripts (`start`, `typecheck`, `lint`, `test`), arquitetura e política de Git Flow do projeto.
   - Marcar todas as fases como concluídas em `docs/PROGRESS.md`.

4. **Validação final**
   - Executar e garantir sucesso em:
     - `npx expo-doctor`
     - `npx tsc --noEmit`
     - `npm run lint` (se configurado)
     - `npm test`

5. **Entrega da Release (Git Flow)**
   - Faça commits finais na branch `release/v1.0.0` (ex.: `chore(release): prepare v1.0.0`).
   - **NÃO faça push ou merge em `main` sem confirmação explícita.**
   - Ao final, forneça ao usuário o bloco exato de comandos Git para revisar, finalizar o merge em `main`, criar a tag anotada `v1.0.0`, sincronizar `develop` e remover a branch de release:
     ```bash
     git checkout main
     git merge --no-ff release/v1.0.0 -m "chore(release): merge v1.0.0 into main"
     git tag -a v1.0.0 -m "Release v1.0.0 — BudgetWise V1 offline-first"
     git checkout develop
     git merge --no-ff release/v1.0.0 -m "chore(release): sync develop with v1.0.0"
     git branch -d release/v1.0.0
     git push origin main develop --tags
     ```
