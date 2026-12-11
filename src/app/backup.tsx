import { useLocalSearchParams } from "expo-router";
import {
  DocumentDownload,
  DocumentUpload,
  ExportSquare,
} from "iconsax-react-nativejs";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Button, Card, ConfirmDialog } from "@/components/ui";
import type { YearMonth } from "@/domain/types";
import { useBackup } from "@/hooks";
import { usePreferences } from "@/providers/PreferencesProvider";
import { formatMonthLabel, getCurrentYearMonth } from "@/utils/dates";

const YEAR_MONTH_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

export default function BackupScreen() {
  const params = useLocalSearchParams<{ yearMonth?: string }>();
  const yearMonth: YearMonth =
    params.yearMonth && YEAR_MONTH_REGEX.test(params.yearMonth)
      ? params.yearMonth
      : getCurrentYearMonth();

  const monthLabel = formatMonthLabel(yearMonth);
  const { theme, reloadPreferences } = usePreferences();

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

  const handleConfirmRestore = async () => {
    await confirmRestore();
    await reloadPreferences();
  };

  const isAnyBusy =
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
      >
        <View className="gap-y-1">
          <Text
            className="text-lg font-bold"
            style={{ color: theme.foreground }}
          >
            Seus dados 100% offline
          </Text>
          <Text
            className="text-sm leading-5"
            style={{ color: theme.mutedForeground }}
          >
            Exporte cópias de segurança em JSON, gere relatórios mensais em CSV
            compatíveis com Excel ou restaure um backup salvo no aparelho.
          </Text>
        </View>

        {statusMessage ? (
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
              {statusMessage}
            </Text>
          </Card>
        ) : null}

        {errorMessage ? (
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
              {errorMessage}
            </Text>
          </Card>
        ) : null}

        <Card className="gap-y-3">
          <View className="flex-row items-center gap-x-2.5">
            <DocumentDownload size={22} color={theme.primary} variant="Bulk" />
            <Text
              className="text-base font-semibold"
              style={{ color: theme.foreground }}
            >
              Backup completo (.json)
            </Text>
          </View>
          <Text
            className="text-sm leading-5"
            style={{ color: theme.mutedForeground }}
          >
            Exporta todas as categorias, serviços, planos, gastos fixos,
            histórico mensal, observações e preferências em JSON versionado.
          </Text>
          <Button
            label="Exportar backup (.json)"
            loading={isExportingJson}
            disabled={isAnyBusy && !isExportingJson}
            onPress={() => void exportJson()}
          />
        </Card>

        <Card className="gap-y-3">
          <View className="flex-row items-center gap-x-2.5">
            <ExportSquare size={22} color={theme.success} variant="Bulk" />
            <Text
              className="text-base font-semibold"
              style={{ color: theme.foreground }}
            >
              Relatório mensal (.csv)
            </Text>
          </View>
          <Text
            className="text-sm leading-5"
            style={{ color: theme.mutedForeground }}
          >
            Exporta os gastos de{" "}
            <Text
              className="font-semibold"
              style={{ color: theme.foreground }}
            >
              {monthLabel}
            </Text>{" "}
            em formato CSV (UTF-8 com separador ponto e vírgula) pronto para
            abrir no Excel.
          </Text>
          <Button
            label="Exportar mês selecionado (.csv)"
            variant="outline"
            loading={isExportingCsv}
            disabled={isAnyBusy && !isExportingCsv}
            onPress={() => void exportCsv(yearMonth)}
          />
        </Card>

        <Card className="gap-y-3" style={{ borderColor: theme.error }}>
          <View className="flex-row items-center gap-x-2.5">
            <DocumentUpload size={22} color={theme.error} variant="Bulk" />
            <Text
              className="text-base font-semibold"
              style={{ color: theme.foreground }}
            >
              Restaurar backup (.json)
            </Text>
          </View>
          <Text
            className="text-sm leading-5"
            style={{ color: theme.mutedForeground }}
          >
            Substitui todos os dados locais atuais pelos dados de um arquivo de
            backup válido (v1 ou v2). A operação é atômica: se o arquivo estiver
            inválido ou corrompido, nada é alterado.
          </Text>
          <Button
            label="Restaurar backup (.json)"
            variant="destructive"
            loading={isPickingFile}
            disabled={isAnyBusy && !isPickingFile}
            onPress={() => void pickBackupFile()}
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
