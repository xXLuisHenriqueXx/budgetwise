import { useLocalSearchParams, useRouter, type Href } from "expo-router";
import {
  DocumentDownload,
  DocumentUpload,
  ExportSquare,
  Eye,
  EyeSlash,
  Moon,
  Notification,
  Wallet2,
} from "iconsax-react-nativejs";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Switch,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { CurrencyInput } from "@/components/expenses/CurrencyInput";
import { Button, Card, Chip, ConfirmDialog } from "@/components/ui";
import type {
  NotificationDaysBefore,
  ThemePreference,
  YearMonth,
} from "@/domain/types";
import { useBackup, useNotifications } from "@/hooks";
import { usePreferences } from "@/providers/PreferencesProvider";
import { RADII, TABULAR_NUMS_STYLE } from "@/theme/tokens";
import { formatCurrency } from "@/utils/currency";
import { formatMonthLabel, getCurrentYearMonth } from "@/utils/dates";
import {
  triggerLightImpact,
  triggerSelectionHaptic,
  triggerSuccessHaptic,
  triggerWarningHaptic,
} from "@/utils/haptics";

const YEAR_MONTH_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

const THEME_OPTIONS: readonly { value: ThemePreference; label: string }[] = [
  { value: "system", label: "Sistema" },
  { value: "light", label: "Claro" },
  { value: "dark", label: "Escuro" },
];

const DAYS_BEFORE_OPTIONS: readonly {
  value: NotificationDaysBefore;
  label: string;
}[] = [
  { value: 0, label: "No dia" },
  { value: 1, label: "1 dia antes" },
  { value: 3, label: "3 dias antes" },
];

const TIME_OPTIONS: readonly string[] = [
  "08:00",
  "09:00",
  "12:00",
  "18:00",
  "20:00",
];

export default function SettingsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ yearMonth?: string }>();
  const yearMonth: YearMonth =
    params.yearMonth && YEAR_MONTH_REGEX.test(params.yearMonth)
      ? params.yearMonth
      : getCurrentYearMonth();
  const monthLabel = formatMonthLabel(yearMonth);

  const {
    theme,
    themePreference,
    isPrivacyMode,
    monthlyBudgetLimitCents,
    notificationsEnabled,
    notificationsDaysBefore,
    notificationsTime,
    notificationsIncludeVariable,
    setThemePreference,
    setPrivacyMode,
    setMonthlyBudgetLimit,
    setNotificationsDaysBefore,
    setNotificationsTime,
    setNotificationsIncludeVariable,
    reloadPreferences,
  } = usePreferences();

  const {
    permissionStatus,
    canAskAgain,
    isRequestingPermission,
    isSendingTest,
    enableNotifications,
    disableNotifications,
    sendTest,
    openSystemSettings,
  } = useNotifications();

  const [limitDraftCents, setLimitDraftCents] = useState<number>(
    monthlyBudgetLimitCents ?? 0,
  );
  const [isSavingLimit, setIsSavingLimit] = useState(false);
  const [prefFeedback, setPrefFeedback] = useState<string | null>(null);
  const [prefError, setPrefError] = useState<string | null>(null);

  const {
    isExportingJson,
    isExportingCsv,
    isPickingFile,
    isRestoring,
    pendingRestore,
    statusMessage,
    errorMessage,
    exportJson,
    exportCsv,
    pickBackupFile,
    cancelPendingRestore,
    confirmRestore,
  } = useBackup();

  const handleSaveLimit = async () => {
    if (limitDraftCents <= 0) {
      setPrefError("Informe um valor maior que zero para definir o teto mensal.");
      setPrefFeedback(null);
      return;
    }

    try {
      setIsSavingLimit(true);
      setPrefError(null);
      await setMonthlyBudgetLimit(limitDraftCents);
      void triggerSuccessHaptic();
      setPrefFeedback(
        `Limite mensal salvo em ${formatCurrency(limitDraftCents)}.`,
      );
    } catch (err) {
      setPrefError(
        err instanceof Error
          ? err.message
          : "Não foi possível salvar o teto mensal.",
      );
    } finally {
      setIsSavingLimit(false);
    }
  };

  const handleRemoveLimit = async () => {
    try {
      setIsSavingLimit(true);
      setPrefError(null);
      await setMonthlyBudgetLimit(null);
      void triggerSuccessHaptic();
      setLimitDraftCents(0);
      setPrefFeedback("Limite mensal removido.");
    } catch (err) {
      setPrefError(
        err instanceof Error
          ? err.message
          : "Não foi possível remover o teto mensal.",
      );
    } finally {
      setIsSavingLimit(false);
    }
  };

  const handleConfirmRestore = async () => {
    await confirmRestore();
    await reloadPreferences();
    void triggerSuccessHaptic();
  };

  const handleToggleNotifications = async (nextValue: boolean) => {
    setPrefFeedback(null);
    setPrefError(null);

    if (!nextValue) {
      void triggerSelectionHaptic();
      await disableNotifications();
      setPrefFeedback("Lembretes de vencimento desativados.");
      return;
    }

    const result = await enableNotifications();
    if (result.granted) {
      void triggerSuccessHaptic();
      setPrefFeedback("Lembretes de vencimento ativados.");
    } else {
      void triggerWarningHaptic();
      setPrefError(
        "Permissão de notificações não concedida. Ative nos ajustes do celular para receber avisos.",
      );
    }
  };

  const handleSendTestNotification = async () => {
    setPrefFeedback(null);
    setPrefError(null);
    void triggerLightImpact();

    const result = await sendTest();
    if (result.ok) {
      void triggerSuccessHaptic();
      setPrefFeedback(
        "Lembrete de teste enviado! Ele vai aparecer em instantes.",
      );
    } else {
      void triggerWarningHaptic();
      setPrefError(
        result.error ?? "Não foi possível enviar o lembrete de teste.",
      );
    }
  };

  const isNotificationPermissionBlocked =
    permissionStatus === "denied" && !canAskAgain;

  const isAnyBackupBusy =
    isExportingJson || isExportingCsv || isPickingFile || isRestoring;

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: theme.background }}
      edges={["bottom"]}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 96 : 0}
      >
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            padding: 16,
            gap: 16,
            paddingBottom: 40,
            flexGrow: 1,
          }}
          keyboardShouldPersistTaps="handled"
        >
          {prefFeedback || statusMessage ? (
            <View
              style={{
                backgroundColor: theme.successSoft,
                borderRadius: RADII.control,
              }}
              className="px-4 py-3.5"
            >
              <Text
                accessibilityLiveRegion="polite"
                className="text-sm font-medium"
                style={{ color: theme.success }}
              >
                {prefFeedback ?? statusMessage}
              </Text>
            </View>
          ) : null}

          {prefError || errorMessage ? (
            <View
              style={{
                backgroundColor: theme.errorSoft,
                borderRadius: RADII.control,
              }}
              className="px-4 py-3.5"
            >
              <Text
                accessibilityRole="alert"
                className="text-sm font-medium"
                style={{ color: theme.error }}
              >
                {prefError ?? errorMessage}
              </Text>
            </View>
          ) : null}

          <Card className="gap-y-3.5">
            <View className="flex-row items-center gap-x-2.5">
              <Moon size={20} color={theme.primary} variant="Bulk" />
              <Text
                className="text-base font-semibold"
                style={{ color: theme.foreground }}
              >
                Aparência
              </Text>
            </View>
            <View className="flex-row gap-x-2">
              {THEME_OPTIONS.map((option) => (
                <Chip
                  key={option.value}
                  label={option.label}
                  selected={themePreference === option.value}
                  onPress={() => {
                    void triggerSelectionHaptic();
                    setPrefFeedback(null);
                    setPrefError(null);
                    void setThemePreference(option.value);
                  }}
                  className="flex-1"
                />
              ))}
            </View>
          </Card>

          <Card className="gap-y-4">
            <View className="flex-row items-center gap-x-2.5">
              <Wallet2 size={20} color={theme.primary} variant="Bulk" />
              <View className="flex-1 gap-y-0.5">
                <Text
                  className="text-base font-semibold"
                  style={{ color: theme.foreground }}
                >
                  Limite mensal opcional
                </Text>
                <Text
                  className="text-xs"
                  style={[{ color: theme.mutedForeground }, TABULAR_NUMS_STYLE]}
                >
                  {monthlyBudgetLimitCents
                    ? `Limite atual: ${formatCurrency(monthlyBudgetLimitCents)}`
                    : "Nenhum limite definido"}
                </Text>
              </View>
            </View>

            <CurrencyInput
              label="Quanto você quer gastar no máximo por mês?"
              amountCents={limitDraftCents}
              onChangeAmountCents={(cents) => {
                setLimitDraftCents(cents);
                setPrefError(null);
              }}
              helperText="Mostra quanto ainda falta no resumo da tela inicial"
            />

            <View className="flex-row gap-x-2.5">
              <Button
                label="Salvar limite"
                size="sm"
                loading={isSavingLimit}
                onPress={() => void handleSaveLimit()}
                className="flex-1"
              />
              {monthlyBudgetLimitCents ? (
                <Button
                  label="Remover"
                  variant="outline"
                  size="sm"
                  disabled={isSavingLimit}
                  onPress={() => void handleRemoveLimit()}
                  className="flex-1"
                />
              ) : null}
            </View>
          </Card>

          <Card className="flex-row items-center justify-between gap-x-3">
            <View className="flex-1 flex-row items-center gap-x-3">
              {isPrivacyMode ? (
                <EyeSlash size={22} color={theme.primary} variant="Bulk" />
              ) : (
                <Eye size={22} color={theme.primary} variant="Bulk" />
              )}
              <View className="flex-1 gap-y-0.5">
                <Text
                  className="text-base font-semibold"
                  style={{ color: theme.foreground }}
                >
                  Esconder valores
                </Text>
                <Text
                  className="text-xs leading-4"
                  style={{ color: theme.mutedForeground }}
                >
                  Oculta os valores em reais na tela inicial e nos gráficos
                </Text>
              </View>
            </View>

            <Switch
              value={isPrivacyMode}
              onValueChange={(value) => {
                void triggerSelectionHaptic();
                void setPrivacyMode(value);
              }}
              accessibilityLabel="Ativar ou desativar modo privacidade"
              trackColor={{
                false: theme.surfaceElevated,
                true: theme.primary,
              }}
              thumbColor={theme.primaryForeground}
            />
          </Card>

          <Card className="gap-y-4">
            <View className="flex-row items-center justify-between gap-x-3">
              <View className="flex-1 flex-row items-center gap-x-3">
                <Notification size={22} color={theme.primary} variant="Bulk" />
                <View className="flex-1 gap-y-0.5">
                  <Text
                    className="text-base font-semibold"
                    style={{ color: theme.foreground }}
                  >
                    Lembretes de vencimento
                  </Text>
                  <Text
                    className="text-xs leading-4"
                    style={{ color: theme.mutedForeground }}
                  >
                    Avisa antes das suas assinaturas e contas vencerem
                  </Text>
                </View>
              </View>

              <Switch
                value={notificationsEnabled}
                disabled={isRequestingPermission}
                onValueChange={(value) => void handleToggleNotifications(value)}
                accessibilityLabel="Ativar lembretes de vencimento"
                trackColor={{
                  false: theme.surfaceElevated,
                  true: theme.primary,
                }}
                thumbColor={theme.primaryForeground}
              />
            </View>

            {isNotificationPermissionBlocked ? (
              <View
                className="gap-y-3 p-3.5"
                style={{
                  backgroundColor: theme.background,
                  borderRadius: RADII.inner,
                }}
              >
                <Text
                  className="text-xs leading-5"
                  style={{ color: theme.mutedForeground }}
                >
                  As notificações estão desativadas nas configurações do
                  celular. Abra os ajustes do aparelho para liberar os avisos do
                  BudgetWise.
                </Text>
                <Button
                  label="Abrir ajustes do celular"
                  variant="outline"
                  size="sm"
                  onPress={() => {
                    void triggerSelectionHaptic();
                    void openSystemSettings();
                  }}
                />
              </View>
            ) : null}

            {notificationsEnabled ? (
              <View className="gap-y-4 pt-1">
                <View className="gap-y-2">
                  <Text
                    className="text-xs font-medium"
                    style={{ color: theme.mutedForeground }}
                  >
                    Quando avisar
                  </Text>
                  <View className="flex-row gap-x-2">
                    {DAYS_BEFORE_OPTIONS.map((option) => (
                      <Chip
                        key={option.value}
                        label={option.label}
                        selected={notificationsDaysBefore === option.value}
                        onPress={() => {
                          void triggerSelectionHaptic();
                          setPrefFeedback(null);
                          setPrefError(null);
                          void setNotificationsDaysBefore(option.value);
                        }}
                        className="flex-1"
                      />
                    ))}
                  </View>
                </View>

                <View className="gap-y-2">
                  <Text
                    className="text-xs font-medium"
                    style={{ color: theme.mutedForeground }}
                  >
                    Horário do lembrete
                  </Text>
                  <View className="flex-row flex-wrap gap-2">
                    {TIME_OPTIONS.map((timeOption) => (
                      <Chip
                        key={timeOption}
                        label={timeOption}
                        selected={notificationsTime === timeOption}
                        onPress={() => {
                          void triggerSelectionHaptic();
                          setPrefFeedback(null);
                          setPrefError(null);
                          void setNotificationsTime(timeOption);
                        }}
                      />
                    ))}
                  </View>
                </View>

                <View
                  className="flex-row items-center justify-between gap-x-3 px-3.5 py-3"
                  style={{
                    backgroundColor: theme.background,
                    borderRadius: RADII.inner,
                  }}
                >
                  <View className="flex-1 gap-y-0.5">
                    <Text
                      className="text-sm font-medium"
                      style={{ color: theme.foreground }}
                    >
                      Avisar também gastos avulsos futuros
                    </Text>
                    <Text
                      className="text-xs leading-4"
                      style={{ color: theme.mutedForeground }}
                    >
                      Inclui contas ou compras registradas com data futura.
                    </Text>
                  </View>

                  <Switch
                    value={notificationsIncludeVariable}
                    onValueChange={(value) => {
                      void triggerSelectionHaptic();
                      setPrefFeedback(null);
                      setPrefError(null);
                      void setNotificationsIncludeVariable(value);
                    }}
                    accessibilityLabel="Avisar também gastos avulsos futuros"
                    trackColor={{
                      false: theme.surfaceElevated,
                      true: theme.primary,
                    }}
                    thumbColor={theme.primaryForeground}
                  />
                </View>

                <Button
                  label="Enviar lembrete de teste"
                  variant="outline"
                  size="sm"
                  loading={isSendingTest}
                  onPress={() => void handleSendTestNotification()}
                />
              </View>
            ) : null}
          </Card>

          <Card className="gap-y-3.5">
            <View className="gap-y-1">
              <Text
                className="text-base font-semibold"
                style={{ color: theme.foreground }}
              >
                Cópia de segurança e planilha
              </Text>
              <Text
                className="text-xs leading-4"
                style={{ color: theme.mutedForeground }}
              >
                Guarde uma cópia dos seus gastos no aparelho ou gere uma
                planilha do mês para abrir no Excel.
              </Text>
            </View>

            <Button
              label="Guardar cópia de segurança"
              loading={isExportingJson}
              disabled={isAnyBackupBusy && !isExportingJson}
              onPress={() => {
                void triggerLightImpact();
                setPrefFeedback(null);
                setPrefError(null);
                void exportJson();
              }}
            >
              <DocumentDownload
                size={18}
                color={theme.primaryForeground}
                variant="Linear"
              />
            </Button>

            <Button
              label={`Planilha de ${monthLabel} (Excel)`}
              variant="outline"
              loading={isExportingCsv}
              disabled={isAnyBackupBusy && !isExportingCsv}
              onPress={() => {
                void triggerLightImpact();
                setPrefFeedback(null);
                setPrefError(null);
                void exportCsv(yearMonth);
              }}
            >
              <ExportSquare size={18} color={theme.primary} variant="Linear" />
            </Button>

            <Button
              label="Restaurar cópia salva"
              variant="destructiveSoft"
              loading={isPickingFile}
              disabled={isAnyBackupBusy && !isPickingFile}
              onPress={() => {
                void triggerWarningHaptic();
                setPrefFeedback(null);
                setPrefError(null);
                void pickBackupFile();
              }}
            >
              <DocumentUpload size={18} color={theme.error} variant="Linear" />
            </Button>

            <Button
              label="Ver detalhes da cópia de segurança"
              variant="ghost"
              size="sm"
              onPress={() =>
                router.push(`/backup?yearMonth=${yearMonth}` as Href)
              }
            />
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>

      <ConfirmDialog
        visible={pendingRestore !== null}
        title="Substituir seus dados atuais?"
        description={
          pendingRestore
            ? `Seus dados atuais serão substituídos pela cópia "${pendingRestore.fileName}" (${pendingRestore.expensesCount} gastos e ${pendingRestore.fixedExpensesCount} assinaturas). Deseja continuar?`
            : ""
        }
        confirmLabel="Restaurar"
        cancelLabel="Cancelar"
        destructive
        loading={isRestoring}
        onCancel={cancelPendingRestore}
        onConfirm={() => void handleConfirmRestore()}
      />
    </SafeAreaView>
  );
}
