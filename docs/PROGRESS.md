# Progresso — BudgetWise V1

## Status Geral

- **Versão alvo:** v1.0.0
- **Expo SDK atual:** `58.1.2` (React Native `0.88.2`, React `19.3.0`, Expo Router `58.0.35`, `expo-sqlite` `58.0.18`, `expo-crypto` `58.0.9`, TypeScript `6.0.3`)
- **Branch atual:** `chore/upgrade-expo-deps` (baseada em `dev`)

## Checklist de Fases

- [x] 00 — Auditoria do repositório, setup Git Flow e atualização do Expo/pacotes
- [ ] 01 — Estrutura `src/`, domínio, utilitários e testes unitários
- [ ] 02 — Camada SQLite, migrations, índices, seed e repositories
- [ ] 03 — Services/Use Cases, validações, transações e geração de gastos fixos
- [ ] 04 — UI base, hooks, dashboard mensal, gráficos e filtros
- [ ] 05 — Telas de cadastro (`/expenses/add`), detalhes/edição (`/expenses/[id]`) e gestão de fixos
- [ ] 06 — QA dos critérios de aceite, polimento e release `v1.0.0`

## Log de Decisões Técnicas

- **Etapa 00 — Expo SDK e dependências:** Atualização de `expo` `~57.0.17` → `~58.1.2` (salto de 1 versão principal), alinhamento completo via `expo install --fix` (`react-native 0.88.2`, `react 19.3.0`, `expo-router ~58.0.35`, `expo-sqlite ~58.0.18`, `react-native-reanimated 4.7.1`, `react-native-worklets 0.13.0`) e instalação de `expo-crypto ~58.0.9` para geração local de UUIDs.
- **Etapa 00 — Gerenciador de pacotes:** Padronizado uso de `pnpm` (v12.21.0) com `pnpm-lock.yaml` e `pnpm-workspace.yaml` (`allowBuilds: { '@parcel/watcher': false }`).
- **Etapa 00 — Tooling e Metro:** Configurados scripts `typecheck` (`tsc --noEmit`), `lint` (`expo lint` com `eslint.config.js` flat + `eslint@^9` compatível com `eslint-config-expo@~58.0.4`) e `test` (`jest --passWithNoTests` com preset `jest-expo`). Adicionado `.wasm` em `config.resolver.assetExts` no `metro.config.js` para suportar `expo-sqlite` no bundle web.
- **Etapa 00 — Git Flow:** Repositório utiliza `dev` (ativa, `origin/dev`) e `master` em vez de `develop`/`main`; branch `chore/upgrade-expo-deps` criada a partir de `dev`.
- **Pendências / Próximos passos:**
  - Revisar e fazer merge de `chore/upgrade-expo-deps` em `dev`.
  - Executar `pnpm run prebuild` antes de gerar novo build nativo Android (pasta local `android/` ignorada pelo git foi gerada ainda no SDK 57).
  - Atualizar/limpar `README.md` (ainda contém boilerplate padrão do `create-expo-app`) na Etapa 01.
  - Iniciar Etapa 01 (`feature/domain-and-utils`).
  - Definir biblioteca de gráficos na Etapa 04 e registrar decisão de schema na Etapa 02.
