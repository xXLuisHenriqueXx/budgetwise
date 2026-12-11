# Prompt 05d — Polimento Visual, Dinamismo e UX Amigável para Leigos

## Objetivo

Elevar o acabamento visual, a clareza e a sensação nativa do BudgetWise antes da release V1, tornando o aplicativo moderno, fluido e intuitivo inclusive para pessoas sem familiaridade com tecnologia — sem alterar regras de negócio, schema SQLite ou contratos de services/repositories.

## Branch e Git Flow

- Crie a branch `feature/ui-ux-polish` a partir de `dev` (após o merge de `feature/daily-ux-polish`).
- Siga estritamente `AGENTS.md` e `docs/PROJECT_SPEC.md`.
- **Escopo estritamente visual/UX:** não alterar migrations, repositories, serviços de domínio ou regras de cálculo.

## Como usar as skills instaladas no `agy`

Ative e combine as skills conforme a responsabilidade de cada uma (adaptando para o nome exato com que estão registradas no ambiente):

1. **Mobbin (`mobbin`):** usar para referenciar padrões consolidados de apps mobile de finanças pessoais (hierarquia do dashboard, listas agrupadas por dia, formulários rápidos de lançamento, bottom/sticky CTA e estados vazios acolhedores).
2. **UI/UX Pro Max (`ui-ux-pro-max`):** usar exclusivamente para fundamentos transferíveis ao React Native — escala tipográfica, ritmo de espaçamento (múltiplos de 4/8pt), contraste WCAG AA nos modos claro e escuro, hierarquia de superfícies e estados de feedback. **Ignorar** padrões exclusivos de web (Tailwind web, estados `hover`, layouts desktop ou CSS incompatível com React Native).
3. **Unslop (`unslop`):** executar como auditoria crítica antes de finalizar os componentes para eliminar clichês de interface gerada por IA (gradientes genéricos, excesso de cards dentro de cards, bordas redundantes, excesso de cores competindo entre si, emojis usados como ícones de UI e microcopy robótica).

## Diretrizes de Design para Usuários Não Técnicos

1. **Linguagem simples e acolhedora:**
   - Revisar todos os textos visíveis nas telas (`/`, `/expenses/add`, `/expenses/[id]`, `/fixed-expenses`, `/settings`, `/backup`).
   - Substituir termos técnicos ou frios por português claro e direto (ex.: `"Gasto avulso"` vs `"Assinatura / Fixo"`, `"Guardar cópia de segurança"` com subtítulo explicando para que serve, mensagens de erro que dizem o que fazer em seguida).
2. **Hierarquia calma e escaneável:**
   - Cada tela deve ter um único ponto focal principal e uma ação primária óbvia na zona alcançável pelo polegar.
   - Reduzir poluição visual: usar mais respiro (espaçamento) e menos caixas com borda pesada.
   - Evitar sobrecarga no Dashboard: organizar filtros secundários (categorias, ordenação, período) de forma compacta ou recolhível com contador de filtros ativos, mantendo busca rápida e resumo fáceis de ler.
3. **Ergonomia mobile e acessibilidade:**
   - Área mínima de toque de `48x48` nos botões principais, seletores de mês e chips interativos.
   - Botões de ação importantes devem combinar ícone consistente (de uma única biblioteca já instalada, ex.: `@expo/vector-icons` ou `lucide-react-native`) + texto curto e legível.
   - Garantir `KeyboardAvoidingView` + comportamento suave de teclado em `/expenses/add`, `/expenses/[id]` e `/settings` para que o teclado não cubra o botão principal de salvar.
   - Respeitar `SafeAreaView` / `useSafeAreaInsets` em todas as telas (incluindo barra inferior em iOS/Android).
4. **Dinamismo sutil e feedback tátil:**
   - Instalar `expo-haptics` via `npx expo install expo-haptics` (caso ainda não esteja instalado) e criar um helper seguro `src/utils/haptics.ts` (com fallback silencioso em ambientes sem suporte) para:
     - toque leve (`selectionAsync` / `ImpactFeedbackStyle.Light`) ao trocar mês, alternar modo privacidade, selecionar chip "Mais usados" ou usar operadores da calculadora;
     - feedback de sucesso (`NotificationFeedbackType.Success`) ao salvar gasto ou concluir exportação;
     - feedback de alerta (`NotificationFeedbackType.Warning`) ao abrir confirmação de exclusão ou restauração.
   - Adicionar micro-interações sutis nos botões/cards (`Pressable` com feedback de escala/opacidade) e transições suaves ao expandir/recolher filtros ou trocar estados. Verificar `package.json` antes: usar `Animated` nativo do React Native (ou `react-native-reanimated` somente se já estiver instalado e configurado no projeto).

## Plano de Execução por Blocos

1. **Bloco 1 — Diagnóstico visual e Design System (`src/theme/tokens.ts` + `src/components/ui/`)**
   - Inspecionar os tokens atuais (`lightTheme` e `darkTheme`) e todos os componentes base.
   - Refinar tipografia (tamanhos, pesos e `fontVariant: ['tabular-nums']` em todos os valores monetários para evitar "pulos" horizontais ao digitar ou trocar de mês), espaçamentos, raios de borda, elevação/sombras sutis e paleta semântica (menos ruído, alto contraste nos dois temas).
   - Padronizar ícones usando uma única família vetorial em todo o app (substituindo eventuais emojis usados como ícone de navegação/ação).
   - Atualizar `Button`, `Card`, `Input`, `Chip`, `EmptyState`, `ErrorState`, `LoadingState` e `ConfirmDialog` com estados de foco, pressionado e desabilitado consistentes.

2. **Bloco 2 — Refino do Dashboard (`/`)**
   - Melhorar o cabeçalho (mês em destaque com navegação clara, acesso legível a privacidade, assinaturas e ajustes).
   - Destacar o `MonthlySummaryCard` com tipografia forte no valor total, badge comparativo legível, média diária discreta e barra de teto mensal limpa.
   - Tornar os gráficos (`CategoryBreakdownChart` e `ExpenseTypeChart`) mais limpos, com legendas alinhadas, `tabular-nums`, bom espaçamento e leitura fácil no modo claro e escuro.
   - Melhorar a `SectionList` agrupada por dia (`Hoje`, `Ontem`, datas) com separação visual leve, subtotal alinhado à direita e `ExpenseListItem` claro (ícone/cor da categoria, título, badge discreto, preview de nota quando houver e ação rápida de duplicar sem poluir a linha).
   - Adicionar botão principal flutuante ou fixo com rótulo (`+ Novo gasto`) fácil de identificar até na primeira abertura do app.

3. **Bloco 3 — Refino dos Formulários e Telas Secundárias (`/expenses/add`, `/expenses/[id]`, `/fixed-expenses`, `/settings`)**
   - Em `/expenses/add`: dar destaque imediato ao campo de valor (`CurrencyInput` grande e convidativo, com barra da calculadora limpa e intuitiva), atalhos "Mais usados" bem espaçados e alternância clara entre `"Gasto do dia a dia"` e `"Fixo / Assinatura"`.
   - Em `/expenses/[id]`: organizar visualmente a leitura/edição, deixar o aviso de ocorrência fixa fácil de entender e posicionar ações destrutivas (excluir) separadas do botão de salvar para evitar toques acidentais.
   - Em `/fixed-expenses`: diferenciar claramente assinaturas ativas e pausadas com status explícito e ações simples.
   - Em `/settings` (e `/backup`, se separada): agrupar em seções limpas com subtítulos explicativos em linguagem simples para quem nunca usou backup manual.

4. **Bloco 4 — Auditoria `unslop` e Validação Técnica**
   - Revisar todas as telas nos modos **Claro**, **Escuro** e **Privacidade ativo**, removendo elementos redundantes, bordas excessivas ou textos técnicos que tenham sobrado.
   - Confirmar que nenhum teste existente quebrou por mudança de texto/label (atualizando testes de UI apenas se houver alteração intencional de copy).
   - Rodar `npx expo-doctor`, `npx tsc --noEmit` e `npm test`.

## Critérios de pronto

- Nenhuma alteração em regras de negócio, migrations ou repositories.
- Zero imports de `expo-sqlite` em `src/app/` ou `src/components/`.
- Valores monetários usando `tabular-nums` e respeitando `isPrivacyMode`.
- Modos claro e escuro harmônicos e legíveis em todas as telas.
- `npx expo-doctor`, `npx tsc --noEmit` e `npm test` passando sem erros.
- `docs/PROGRESS.md` atualizado com as decisões de design e melhorias aplicadas.
- Commits convencionais organizados na branch `feature/ui-ux-polish`. Não fazer merge em `dev` automaticamente.
