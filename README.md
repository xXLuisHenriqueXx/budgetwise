# BudgetWise

Aplicativo mobile offline-first de organização financeira pessoal construído com Expo, React Native, TypeScript, Expo Router e `expo-sqlite`.

## Stack

- **Expo SDK 58** + **React Native 0.88** + **TypeScript (strict)**
- **Expo Router** (`src/app/`)
- **SQLite local** via `expo-sqlite` + UUIDs locais via `expo-crypto`
- **Estilização** com Tailwind CSS v4 + Uniwind
- **Qualidade:** ESLint (`eslint-config-expo/flat`) e Jest (`jest-expo`)

## Scripts

```bash
pnpm install           # Instala as dependências
pnpm start             # Inicia o Metro Bundler (expo start -c)
pnpm run typecheck     # Valida tipos (tsc --noEmit)
pnpm run lint          # Executa o ESLint (expo lint)
pnpm test              # Executa a suíte de testes unitários (Jest)
pnpm run prebuild      # Gera os projetos nativos (expo prebuild --clean)
```

## Documentação

- [Especificação da V1](docs/PROJECT_SPEC.md)
- [Progresso e decisões técnicas](docs/PROGRESS.md)
- [Regras de arquitetura e fluxo](AGENTS.md)
