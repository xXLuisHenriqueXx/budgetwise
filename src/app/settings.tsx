import { useLocalSearchParams, useRouter, type Href } from "expo-router";
import {
  DocumentDownload,
  DocumentUpload,
  ExportSquare,
  Eye,
  EyeSlash,
  Moon,
  Wallet2,
} from "iconsax-react-nativejs";
import { useState } from "react";
import { ScrollView, Switch, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { CurrencyInput } from "@/components/expenses/CurrencyInput";
import { Button, Card, Chip, ConfirmDialog } from "@/components/ui";
import type { ThemePreference, YearMonth } from "@/domain/types";
import { useBackup } from "@/hooks";
import { usePreferences } from "@/providers/PreferencesProvider";
import { formatCurrency } from "@/utils/currency";
import { formatMonthLabel, getCurrentYearMonth } from "@/utils/dates";

const YEAR_MONTH_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

const THEME_OPTIONS: readonly { value: ThemePreference; label: string }[] = [
  { value: "system", label: "Sistema" },
  { value: "light", label: "Claro" },
  { value: "dark", label: "Escuro" },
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
    setThemePreference,
    setPrivacyMode,
    setMonthlyBudgetLimit,
    reloadPreferences,
  } = usePreferences();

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
      setPrefFeedback(
        `Teto mensal salvo em ${formatCurrency(limitDraftCents)}.`,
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
      setLimitDraftCents(0);
      setPrefFeedback("Teto mensal removido.");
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
  };

  const isAnyBackupBusy =
    isExportingJson || isExportingCsv || isPickingFile || isRestoring;

  return (
    <SafeAreaView
      className="flex-1"
      style={{ backgroundColor: theme.background }}
      edges={["bottom"]}
    >
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
      >
        {prefFeedback || statusMessage ? (
          <Card
            style={{
              backgroundColor: theme.successSoft,
              borderColor: theme.success,
            }}
            className="py-3.5"
          >
            <Text
              accessibilityLiveRegion="polite"
              className="text-sm font-medium"
              style={{ color: theme.success }}
            >
              {prefFeedback ?? statusMessage}
            </Text>
          </Card>
        ) : null}

        {prefError || errorMessage ? (
          <Card
            style={{
              backgroundColor: theme.errorSoft,
              borderColor: theme.error,
            }}
            className="py-3.5"
          >
            <Text
              accessibilityRole="alert"
              className="text-sm font-medium"
              style={{ color: theme.error }}
            >
              {prefError ?? errorMessage}
            </Text>
          </Card>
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
            <View className="flex-1">
              <Text
                className="text-base font-semibold"
                style={{ color: theme.foreground }}
              >
                Teto mensal opcional
              </Text>
              <Text
                className="text-xs"
                style={{ color: theme.mutedForeground }}
              >
                {monthlyBudgetLimitCents
                  ? `Teto atual: ${formatCurrency(monthlyBudgetLimitCents)}`
                  : "Nenhum teto definido no momento"}
              </Text>
            </View>
          </View>

          <CurrencyInput
            label="Limite de gastos do mês"
            amountCents={limitDraftCents}
            onChangeAmountCents={(cents) => {
              setLimitDraftCents(cents);
              setPrefError(null);
            }}
            helperText="Exibe barra de progresso no card de resumo do dashboard"
          />

          <View className="flex-row gap-x-2.5">
            <Button
              label="Salvar teto"
              size="sm"
              loading={isSavingLimit}
              onPress={() => void handleSaveLimit()}
              className="flex-1"
            />
            {monthlyBudgetLimitCents ? (
              <Button
                label="Remover teto"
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
                Modo privacidade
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
            onValueChange={(value) => void setPrivacyMode(value)}
            accessibilityLabel="Ativar ou desativar modo privacidade"
            trackColor={{
              false: theme.surfaceElevated,
              true: theme.primary,
            }}
            thumbColor={theme.primaryForeground}
          />
        </Card>

        <Card className="gap-y-3.5">
          <View className="gap-y-1">
            <Text
              className="text-base font-semibold"
              style={{ color: theme.foreground }}
            >
              Dados e Backup offline
            </Text>
            <Text className="text-xs" style={{ color: theme.mutedForeground }}>
              Exporte seus dados em JSON/CSV ou restaure um backup local.
            </Text>
          </View>

          <Button
            label="Exportar backup (.json)"
            loading={isExportingJson}
            disabled={isAnyBackupBusy && !isExportingJson}
            onPress={() => {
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
            label={`Exportar ${monthLabel} (.csv)`}
            variant="outline"
            loading={isExportingCsv}
            disabled={isAnyBackupBusy && !isExportingCsv}
            onPress={() => {
              setPrefFeedback(null);
              setPrefError(null);
              void exportCsv(yearMonth);
            }}
          >
            <ExportSquare size={18} color={theme.primary} variant="Linear" />
          </Button>

          <Button
            label="Restaurar backup (.json)"
            variant="destructive"
            loading={isPickingFile}
            disabled={isAnyBackupBusy && !isPickingFile}
            onPress={() => {
              setPrefFeedback(null);
              setPrefError(null);
              void pickBackupFile();
            }}
          >
            <DocumentUpload
              size={18}
              color={theme.errorForeground}
              variant="Linear"
            />
          </Button>

          <Button
            label="Abrir tela dedicada de backup"
            variant="ghost"
            size="sm"
            onPress={() =>
              router.push(`/backup?yearMonth=${yearMonth}` as Href)
            }
          />
        </Card>
      </ScrollView>

      <ConfirmDialog
        visible={pendingRestore !== null}
        title="Substituir dados locais?"
        description={
          pendingRestore
            ? `Os dados locais atuais serão substituídos permanentemente pelo arquivo "${pendingRestore.fileName}" (${pendingRestore.expensesCount} gastos e ${pendingRestore.fixedExpensesCount} gastos fixos). Deseja continuar?`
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
