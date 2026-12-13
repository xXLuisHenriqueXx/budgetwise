# Prompt de Diagnóstico e Correção — Layout Mobile e Android Edge-to-Edge

## Sintoma reportado no aparelho Android

Ao abrir o aplicativo após o build nativo, a tela inicial aparece quebrada/colapsada, exibindo apenas a parte inferior de um botão logo abaixo da status bar.

## Objetivo

Auditar toda a hierarquia visual de layout, safe areas, containers flex, posicionamento absoluto, listas e gráficos em todas as telas do app, identificar a causa raiz do colapso no Android e corrigir sem alterar regras de negócio, services ou SQLite.

## Regras de Execução

- Siga estritamente `AGENTS.md`.
- Se estiver em `develop`, crie a branch `fix/android-ui-layout` a partir de `develop` (se já estiver em `feature/ui-ux-polish`, corrija nela mesma).
- Antes de editar, inspecione os arquivos e liste no seu diagnóstico as causas exatas encontradas.

## Checklist Obrigatório de Auditoria

1. **Árvore raiz (`src/app/_layout.tsx` e `src/providers/*`)**
   - Confirmar que `SafeAreaProvider` (de `react-native-safe-area-context`) envolve toda a aplicação no nível mais externo possível.
   - Se `GestureHandlerRootView` estiver sendo usado, garantir `style={{ flex: 1 }}`.
   - Verificar `DatabaseProvider`, `PreferencesProvider` e qualquer wrapper intermediário para garantir que nenhum retorno de `children` (nem estados de loading/erro) esteja dentro de uma `<View>` sem `flex: 1`.
   - Verificar a configuração do `Stack` do Expo Router (`headerShown`, `headerTransparent`, `contentStyle`) e da `StatusBar` considerando Android edge-to-edge ativo por padrão no Expo moderno.

2. **Colapso de altura e posicionamento absoluto (`src/app/index.tsx` e telas secundárias)**
   - Verificar se o container raiz de **todas** as telas (`/`, `/expenses/add`, `/expenses/[id]`, `/fixed-expenses`, `/settings`, `/backup`) possui `flex: 1` e cor de fundo explícita do tema ativo.
   - Procurar todo uso de `position: 'absolute'` (FAB `+ Novo gasto`, headers flutuantes, overlays, modais) e verificar se algum container pai tem altura indefinida/colapsada (`0`) ou `overflow: 'hidden'` cortando o conteúdo.
   - Em `SectionList`, `FlatList` e `ScrollView`, garantir `style={{ flex: 1 }}` e `contentContainerStyle={{ flexGrow: 1, paddingBottom: ... }}` (com espaço extra suficiente para não ficar atrás do FAB nem da barra de navegação do Android).

3. **Safe Area no Android**
   - Garantir **zero** imports de `SafeAreaView` vindo de `react-native` — usar exclusivamente `SafeAreaView` ou `useSafeAreaInsets` de `react-native-safe-area-context`.
   - Evitar conflito de espaçamento no topo:
     - Quando o header nativo do Expo Router estiver visível (`headerShown: true`), não duplicar `edges={['top']}` desnecessariamente.
     - Quando `headerShown: false`, aplicar `insets.top` (ou `SafeAreaView` com `edges={['top']}`) no container superior para nada ficar atrás da status bar.
   - Aplicar `insets.bottom` em botões fixos no rodapé, FABs e modais para não ficarem sob a barra de gestos/botões do Android.

4. **Gráficos, `ListHeaderComponent` e estados vazios**
   - Verificar `CategoryBreakdownChart`, `ExpenseTypeChart` e wrappers SVG: garantir dimensões numéricas válidas (nunca `NaN`, `0` inesperado ou `flex: 1` sem altura fixa dentro de `ListHeaderComponent` / `ScrollView`).
   - Verificar se `EmptyState` ou `LoadingState` não quebram o layout quando renderizados dentro de `SectionList` (`ListEmptyComponent`) ou `ScrollView`.
   - Verificar `KeyboardAvoidingView` em `/expenses/add`, `/expenses/[id]` e `/settings` no Android para garantir que não colapse a altura da tela.

5. **Validação**
   - Rodar `npx tsc --noEmit` e `npm test`.
   - Garantir zero imports de `expo-sqlite` em `src/app/` ou `src/components/`.
   - Fazer commits convencionais `fix(ui): ...` descrevendo exatamente o que foi corrigido e atualizar `docs/PROGRESS.md`.
   - Não fazer merge em `develop` automaticamente.
