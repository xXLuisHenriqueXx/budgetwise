# Prompt 05e — Lembretes Locais Offline de Vencimento e Onboarding de Notificações

## Objetivo

Implementar notificações locais agendadas (`expo-notifications`) 100% offline para avisar sobre vencimentos de **gastos fixos ativos** e **gastos variáveis com data futura**, com tela explicativa amigável no primeiro acesso (pre-permission) e gerenciamento completo em `/settings`.

## Branch e Git Flow

- Crie a branch `feature/offline-notifications` a partir de `develop` (após integrar as correções de UI).
- Siga estritamente `AGENTS.md`, o design system refinado na etapa `05d` e a arquitetura em camadas (`UI -> Hooks -> Services -> Repositories -> SQLite`).
- Não adicione push notifications, backend ou novas migrations no SQLite (reutilizar a tabela `app_settings` da etapa `05c`).

## Tarefas

### Bloco 1 — Instalação e Configuração Nativa (`expo-notifications`)

1. Instale via `npx expo install expo-notifications`.
2. Configure o plugin em `app.json` respeitando estritamente a sintaxe válida de array quando houver opções (ex.: `["expo-notifications", { ... }]`) ou string simples `"expo-notifications"`. **Não** adicione `cmakeVersion` nem `expo-build-properties` no `app.json`.
3. Configure `Notifications.setNotificationHandler` na inicialização para permitir exibir alertas também quando o app estiver aberto (essencial para o botão de teste).
4. Criar helper para registrar o canal Android (`due-reminders`, nome `"Lembretes de vencimento"`, importância padrão) antes de solicitar permissão ou agendar avisos.

### Bloco 2 — Preferências e Planejador Puro (`src/utils/notificationPlanner.ts`)

1. **Chaves persistidas em `app_settings` (via `settingsRepository` / `settingsService`):**
   - `notifications_onboarding_seen`: `'true' | 'false'` (padrão `'false'`)
   - `notifications_enabled`: `'true' | 'false'` (padrão `'false'`)
   - `notifications_days_before`: `'0' | '1' | '3'` (padrão `'1'` — 1 dia antes)
   - `notifications_time`: `'HH:MM'` (padrão `'09:00'`)
   - `notifications_include_variable`: `'true' | 'false'` (padrão `'true'`)
   - Expor essas preferências e seus setters no `PreferencesProvider`.

2. **Motor puro de cálculo (`src/utils/notificationPlanner.ts` — sem dependência de UI ou SQLite):**
   - Criar `buildNotificationSchedulePlan(params)` com horizonte padrão de **60 dias** a partir de `todayIsoDate`:
     - **Gastos fixos ativos:** para cada mês coberto pelo horizonte, calcular a data de ocorrência com `buildOccurrenceDateForMonth(startDate, yearMonth)`, respeitando `start_date`, `end_date`, `active === true` e ignorando meses presentes em `fixed_expense_skips`.
     - **Gastos variáveis futuros:** quando `includeVariable === true`, incluir gastos `VARIABLE` com `expense_date >= todayIsoDate` dentro do horizonte.
     - **Data/hora do disparo:** calcular `dueDate - daysBefore` no horário `reminderTime` (`HH:MM`) no fuso local do aparelho; ignorar disparos que já ficaram no passado (`<= nowTimestamp`).
     - **Agrupamento por dia (anti-spam):** consolidar todos os itens que disparam na mesma data para o mesmo vencimento em **uma única notificação**:
       - 1 item: título natural conforme antecedência (`"Netflix vence amanhã"`, `"Conta de luz vence hoje"`, `"Spotify vence em 3 dias"`) e corpo com valor formatado (`"Valor previsto: R$ 59,90"`).
       - Múltiplos itens: título consolidado (`"3 gastos vencem amanhã"`) e corpo resumindo até 2 nomes + contador (`"Netflix, Spotify e +1 — Total: R$ 120,00"`).
     - **Respeito ao Modo Privacidade:** quando `isPrivacyMode === true`, omitir valores em reais do corpo da notificação (ex.: `"Netflix, Spotify e +1. Abra o app para conferir."`).
     - **Limite de segurança:** limitar o plano a no máximo 45 notificações agendadas para permanecer confortavelmente dentro dos limites de agendamento do sistema operacional.

### Bloco 3 — Serviço de Reconciliação Idempotente (`src/services/notifications/`)

1. Criar `src/services/notifications/notificationService.ts`:
   - `getNotificationPermissionStatus()`: retorna `'granted' | 'denied' | 'undetermined'` + `canAskAgain`.
   - `requestNotificationPermission()`: garante criação do canal Android e solicita permissão nativa.
   - `openSystemNotificationSettings()`: abre configurações do app via `Linking.openSettings()`.
   - `rescheduleAllNotifications()`:
     - Lê preferências atuais, modo privacidade e status de permissão.
     - Cancela os agendamentos locais anteriores (`cancelAllScheduledNotificationsAsync`).
     - Se `notifications_enabled !== true` ou permissão não concedida, encerra de forma limpa.
     - Consulta gastos fixos ativos, skips do período e gastos variáveis futuros via repositórios.
     - Gera o plano com `buildNotificationSchedulePlan` e agenda cada item usando trigger explícito `Notifications.SchedulableTriggerInputTypes.DATE` (`{ type: SchedulableTriggerInputTypes.DATE, date, channelId: 'due-reminders' }`).
     - Não usar `catch {}` vazio: registrar/retornar erro estruturado de forma segura sem quebrar operações de CRUD caso o agendamento falhe.
   - `sendTestNotification()`: valida permissão/canal e agenda uma notificação de demonstração em 2 segundos (ex.: `"Tudo certo com seus lembretes"`), respeitando o modo privacidade.

2. **Pontos automáticos de reconciliação (best-effort após persistência no SQLite):**
   - Ao criar, editar ou pausar/reativar um gasto fixo.
   - Ao criar, editar ou excluir um gasto (para refletir novos skips ou variáveis futuros).
   - Ao restaurar backup JSON (`importFullBackupJson`).
   - Ao alterar qualquer preferência de notificação ou alternar o modo privacidade.
   - Ao app voltar para primeiro plano (`AppState` mudando para `'active'`), evitando chamadas redundantes em sequência.

### Bloco 4 — Tela de Primeiro Acesso (Pre-Permission) e Controles em `/settings`

1. **Tela `src/app/notifications-onboarding.tsx`:**
   - Exibida uma única vez no primeiro acesso quando `DatabaseProvider` e `PreferencesProvider` estiverem prontos e `notifications_onboarding_seen === false`.
   - Seguir fielmente o design system da etapa `05d` (modo claro e escuro, linguagem simples para usuários não técnicos, ícones vetoriais da família padrão do app, `SafeAreaView` de `react-native-safe-area-context`, `flex: 1`, haptics sutis).
   - Conteúdo claro e direto:
     - Título acolhedor (ex.: `"Quer receber avisos antes das contas vencerem?"`).
     - 3 benefícios objetivos com ícones:
       1. Evite esquecer assinaturas e contas do mês.
       2. Você escolhe quantos dias antes e o horário do aviso.
       3. Funciona offline no seu aparelho, sem spam.
     - Botão primário: **"Ativar lembretes"** -> solicita permissão do sistema; se concedida, ativa `notifications_enabled`, marca `notifications_onboarding_seen = true`, agenda lembretes e redireciona (`router.replace('/')`). Se negada pelo usuário, marca `notifications_onboarding_seen = true`, exibe aviso rápido informando que ele pode ativar depois em Preferências e redireciona para `/`.
     - Botão secundário: **"Agora não"** -> marca `notifications_onboarding_seen = true` (mantendo desativado) e redireciona para `/`.
   - Registrar a rota no `Stack` de `src/app/_layout.tsx` com `headerShown: false`.

2. **Seção "Lembretes de vencimento" em `src/app/settings.tsx`:**
   - Switch **"Ativar lembretes"** com subtítulo explicativo.
   - Quando a permissão estiver negada no sistema (`!canAskAgain`), exibir card discreto explicando como reativar com botão **"Abrir ajustes do celular"** (`openSystemNotificationSettings`).
   - Quando ativado, exibir controles simples:
     - Antecedência em chips: **"No dia"** (`0`), **"1 dia antes"** (`1`), **"3 dias antes"** (`3`).
     - Horário em chips práticos (sem precisar instalar date picker nativo extra): `08:00`, `09:00`, `12:00`, `18:00`, `20:00`.
     - Switch **"Avisar também gastos avulsos futuros"** com subtítulo: _"Inclui contas ou compras registradas com data futura."_
     - Botão secundário **"Enviar lembrete de teste"** com feedback visual de confirmação.

### Bloco 5 — Testes Unitários

- Criar testes em `src/utils/__tests__/notificationPlanner.test.ts` cobrindo:
  - Gasto fixo ativo gerando lembretes para os próximos 2 meses, incluindo dia 31 em fevereiro.
  - Gasto fixo pausado/encerrado e mês presente em `fixed_expense_skips` não geram lembrete.
  - Gasto variável futuro incluído quando `includeVariable = true` e omitido quando `false`.
  - Agrupamento de múltiplos vencimentos no mesmo dia em uma única notificação.
  - Modo privacidade omitindo valores monetários no texto.
  - Descarte de horários já passados e respeito ao limite máximo de 45 agendamentos.
- Criar testes em `src/services/notifications/__tests__/notificationService.test.ts` mockando `expo-notifications` para validar:
  - Cancelamento anterior + reagendamento idempotente.
  - Limpeza completa quando o usuário desativa os lembretes.
  - Comportamento seguro quando permissão é negada.

## Critérios de pronto

- Zero imports de `expo-sqlite` em `src/app/` ou `src/components/`.
- Sem quebra de layout no Android (`flex: 1` e `react-native-safe-area-context` em `notifications-onboarding.tsx` e `settings.tsx`).
- `npx expo-doctor`, `npx tsc --noEmit` e `npm test` passando sem erros.
- `docs/PROGRESS.md` atualizado.
- Commits convencionais organizados por bloco na branch `feature/offline-notifications`. Não fazer merge em `develop` automaticamente.
