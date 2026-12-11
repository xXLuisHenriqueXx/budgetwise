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
import { COLORS } from "@/theme/tokens";
import { formatMonthLabel, getCurrentYearMonth } from "@/utils/dates";

const YEAR_MONTH_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

export default function BackupScreen() {
  const params = useLocalSearchParams<{ yearMonth?: string }>();
  const yearMonth: YearMonth =
    params.yearMonth && YEAR_MONTH_REGEX.test(params.yearMonth)
      ? params.yearMonth
      : getCurrentYearMonth();

  const monthLabel = formatMonthLabel(yearMonth);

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

  const isAnyBusy =
    isExportingJson || isExportingCsv || isPickingFile || isRestoring;

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["bottom"]}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }}
      >
        <View className="gap-y-1">
          <Text className="text-lg font-bold text-foreground">
            Seus dados 100% offline
          </Text>
          <Text className="text-sm leading-5 text-foreground/70">
            Exporte cópias de segurança em JSON, gere relatórios mensais em CSV
            compatíveis com Excel ou restaure um backup salvo no aparelho.
          </Text>
        </View>

        {statusMessage ? (
          <Card className="border-success/40 bg-success/10 py-3.5">
            <Text
              accessibilityLiveRegion="polite"
              className="text-sm font-medium text-success"
            >
              {statusMessage}
            </Text>
          </Card>
        ) : null}

        {errorMessage ? (
          <Card className="border-error/40 bg-error/10 py-3.5">
            <Text
              accessibilityRole="alert"
              className="text-sm font-medium text-error"
            >
              {errorMessage}
            </Text>
          </Card>
        ) : null}

        <Card className="gap-y-3">
          <View className="flex-row items-center gap-x-2.5">
            <DocumentDownload
              size={22}
              color={COLORS.primary}
              variant="Bulk"
            />
            <Text className="text-base font-semibold text-foreground">
              Backup completo (.json)
            </Text>
          </View>
          <Text className="text-sm leading-5 text-foreground/70">
            Exporta todas as categorias, serviços, planos, gastos fixos,
            histórico mensal e exclusões em um único arquivo JSON versionado.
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
            <ExportSquare size={22} color={COLORS.success} variant="Bulk" />
            <Text className="text-base font-semibold text-foreground">
              Relatório mensal (.csv)
            </Text>
          </View>
          <Text className="text-sm leading-5 text-foreground/70">
            Exporta os gastos de{" "}
            <Text className="font-semibold text-foreground">{monthLabel}</Text>{" "}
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

        <Card className="gap-y-3 border-error/25">
          <View className="flex-row items-center gap-x-2.5">
            <DocumentUpload size={22} color={COLORS.error} variant="Bulk" />
            <Text className="text-base font-semibold text-foreground">
              Restaurar backup (.json)
            </Text>
          </View>
          <Text className="text-sm leading-5 text-foreground/70">
            Substitui todos os dados locais atuais pelos dados de um arquivo de
            backup válido. A operação é atômica: se o arquivo estiver inválido
            ou corrompido, nada é alterado.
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
        onConfirm={() => void confirmRestore()}
      />
    </SafeAreaView>
  );
}
