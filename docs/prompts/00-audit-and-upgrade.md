# Prompt 00 — Auditoria Inicial e Atualização de Pacotes

## Objetivo

Inspecionar o estado atual do repositório `budgetwise`, configurar a estrutura documental/Git Flow e atualizar o Expo SDK e dependências de forma segura antes de iniciar o desenvolvimento das features.

## Regras de Execução

- Siga estritamente `AGENTS.md`.
- Crie a branch `chore/upgrade-expo-deps` a partir de `develop`.
- Não implemente telas ou regras de negócio ainda.

## Passos Obrigatórios

1. **Diagnóstico inicial (somente leitura)**
   - Inspecione `package.json`, `app.json` (ou `app.config.*`), `tsconfig.json`, estrutura de pastas existente e lockfile (`package-lock.json`, `yarn.lock` ou `pnpm-lock.yaml`).
   - Identifique o gerenciador de pacotes em uso e a versão atual do `expo`, `expo-router`, `react`, `react-native` e `typescript`.
   - Rode `npx expo-doctor` e `npx expo install --check` (ou equivalente) para mapear incompatibilidades e pacotes desatualizados.
   - Apresente um relatório curto antes de alterar arquivos críticos se houver salto de mais de 2 versões principais do Expo SDK (ex.: SDK 50 -> mais recente), pois saltos grandes costumam funcionar melhor degrau a degrau ou recriando configs nativas/Metro.

2. **Plano e execução da atualização**
   - Atualize `expo` para a versão estável mais recente compatível (verifique a versão atual no registro npm; não assuma o número "Expo 57" citado na spec sem validar se existe).
   - Rode `npx expo install --fix` para alinhar todas as dependências oficiais ao SDK instalado.
   - Verifique e instale dependências base previstas para a V1, se ainda não estiverem presentes: `expo-sqlite` e `expo-crypto` (para geração local de UUID).
   - Remova configurações obsoletas em `babel.config.js`, `metro.config.js`, `app.json` e `tsconfig.json` conforme as breaking changes do SDK atualizado.
   - Configure scripts úteis no `package.json` se faltarem: `typecheck` (`tsc --noEmit`), `lint` e `test`.

3. **Validação**
   - Execute `npx expo-doctor`.
   - Execute `npx tsc --noEmit`.
   - Verifique se o bundler inicia sem erros de resolução de módulo (`npx expo export --platform web` ou inicialização do Metro com validação de bundle).
   - Se o projeto possuir arquivos de exemplo/template do Expo que não serão usados, apenas liste-os para limpeza na Etapa 01.

4. **Entrega e Git**
   - Atualize `docs/PROGRESS.md` com a versão final do Expo SDK, React Native, Expo Router e `expo-sqlite`.
   - Faça commits organizados na branch `chore/upgrade-expo-deps` (ex.: `chore(deps): upgrade expo sdk and align packages`, `chore(config): update tsconfig and expo config`).
   - NÃO faça merge em `develop` automaticamente; informe os comandos para revisão.
