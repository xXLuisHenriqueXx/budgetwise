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
import { RADII } from "@/theme/tokens";
import { formatMonthLabel, getCurrentYearMonth } from "@/utils/dates";
import {
  triggerLightImpact,
  triggerSuccessHaptic,
  triggerWarningHaptic,
} from "@/utils/haptics";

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
    void triggerSuccessHaptic();
  };

  const isAnyBusy =
    isExportingJson || isExportingCsv || isPickingFile || isRestoring;

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: theme.background }}
      edges={["bottom"]}
    >
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          padding: 16,
          gap: 16,
          paddingBottom: 40,
          flexGrow: 1,
        }}
      >
        <View className="gap-y-1">
          <Text
            className="text-lg font-bold"
            style={{ color: theme.foreground }}
          >
            Seus dados ficam só no seu aparelho
          </Text>
          <Text
            className="text-sm leading-5"
            style={{ color: theme.mutedForeground }}
          >
            Salve uma cópia de segurança para trocar de celular sem perder seu
            histórico ou gere uma planilha do mês.
          </Text>
        </View>

        {statusMessage ? (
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
              {statusMessage}
            </Text>
          </View>
        ) : null}

        {errorMessage ? (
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
              {errorMessage}
            </Text>
          </View>
        ) : null}

        <Card className="gap-y-3.5">
          <View className="flex-row items-center gap-x-2.5">
            <DocumentDownload size={22} color={theme.primary} variant="Bulk" />
            <Text
              className="text-base font-semibold"
              style={{ color: theme.foreground }}
            >
              Cópia de segurança completa
            </Text>
          </View>
          <Text
            className="text-sm leading-5"
            style={{ color: theme.mutedForeground }}
          >
            Guarda todos os seus gastos, assinaturas, categorias, observações e
            preferências em um único arquivo para restaurar quando precisar.
          </Text>
          <Button
            label="Guardar cópia de segurança"
            loading={isExportingJson}
            disabled={isAnyBusy && !isExportingJson}
            onPress={() => {
              void triggerLightImpact();
              void exportJson();
            }}
          />
        </Card>

        <Card className="gap-y-3.5">
          <View className="flex-row items-center gap-x-2.5">
            <ExportSquare size={22} color={theme.success} variant="Bulk" />
            <Text
              className="text-base font-semibold"
              style={{ color: theme.foreground }}
            >
              Planilha do mês (Excel)
            </Text>
          </View>
          <Text
            className="text-sm leading-5"
            style={{ color: theme.mutedForeground }}
          >
            Gera uma planilha com os gastos de{" "}
            <Text
              className="font-semibold"
              style={{ color: theme.foreground }}
            >
              {monthLabel}
            </Text>{" "}
            pronta para abrir no Excel ou Google Planilhas.
          </Text>
          <Button
            label={`Exportar planilha de ${monthLabel}`}
            variant="outline"
            loading={isExportingCsv}
            disabled={isAnyBusy && !isExportingCsv}
            onPress={() => {
              void triggerLightImpact();
              void exportCsv(yearMonth);
            }}
          />
        </Card>

        <Card className="gap-y-3.5">
          <View className="flex-row items-center gap-x-2.5">
            <DocumentUpload size={22} color={theme.error} variant="Bulk" />
            <Text
              className="text-base font-semibold"
              style={{ color: theme.foreground }}
            >
              Restaurar cópia salva
            </Text>
          </View>
          <Text
            className="text-sm leading-5"
            style={{ color: theme.mutedForeground }}
          >
            Substitui os dados atuais pelos de uma cópia de segurança salva
            anteriormente. Se o arquivo não for válido, nada será alterado.
          </Text>
          <Button
            label="Restaurar cópia salva"
            variant="destructiveSoft"
            loading={isPickingFile}
            disabled={isAnyBusy && !isPickingFile}
            onPress={() => {
              void triggerWarningHaptic();
              void pickBackupFile();
            }}
          />
        </Card>
      </ScrollView>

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
