import * as DocumentPicker from "expo-document-picker";
import { File } from "expo-file-system";
import { useCallback, useState } from "react";

import type { YearMonth } from "@/domain/types";
import {
  exportFullBackupJson,
  exportMonthlyExpensesCsv,
  importFullBackupJson,
  validateBackupPayload,
} from "@/services/backup";
import { ValidationError } from "@/services/errors";

export interface PendingBackupRestore {
  fileName: string;
  rawJson: string;
  expensesCount: number;
  fixedExpensesCount: number;
}

export interface UseBackupResult {
  isExportingJson: boolean;
  isExportingCsv: boolean;
  isPickingFile: boolean;
  isRestoring: boolean;
  pendingRestore: PendingBackupRestore | null;
  statusMessage: string | null;
  errorMessage: string | null;
  exportJson: () => Promise<void>;
  exportCsv: (yearMonth: YearMonth) => Promise<void>;
  pickBackupFile: () => Promise<void>;
  cancelPendingRestore: () => void;
  confirmRestore: () => Promise<void>;
}

function getFriendlyErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof ValidationError) {
    const firstFieldMessage = Object.values(err.fieldErrors)[0];
    return firstFieldMessage ?? err.message;
  }
  return err instanceof Error ? err.message : fallback;
}

export function useBackup(): UseBackupResult {
  const [isExportingJson, setIsExportingJson] = useState(false);
  const [isExportingCsv, setIsExportingCsv] = useState(false);
  const [isPickingFile, setIsPickingFile] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [pendingRestore, setPendingRestore] =
    useState<PendingBackupRestore | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const exportJson = useCallback(async () => {
    try {
      setIsExportingJson(true);
      setStatusMessage(null);
      setErrorMessage(null);

      const result = await exportFullBackupJson();
      if (result.shared) {
        setStatusMessage(`Backup "${result.fileName}" exportado com sucesso.`);
      } else {
        setStatusMessage(
          `Compartilhamento indisponível neste dispositivo. Backup salvo em cache: ${result.fileName}.`,
        );
      }
    } catch (err) {
      setErrorMessage(
        getFriendlyErrorMessage(
          err,
          "Não foi possível exportar o backup em JSON.",
        ),
      );
    } finally {
      setIsExportingJson(false);
    }
  }, []);

  const exportCsv = useCallback(async (yearMonth: YearMonth) => {
    try {
      setIsExportingCsv(true);
      setStatusMessage(null);
      setErrorMessage(null);

      const result = await exportMonthlyExpensesCsv(yearMonth);
      if (result.shared) {
        setStatusMessage(`Relatório "${result.fileName}" exportado com sucesso.`);
      } else {
        setStatusMessage(
          `Compartilhamento indisponível neste dispositivo. CSV salvo em cache: ${result.fileName}.`,
        );
      }
    } catch (err) {
      setErrorMessage(
        getFriendlyErrorMessage(
          err,
          "Não foi possível exportar o relatório mensal em CSV.",
        ),
      );
    } finally {
      setIsExportingCsv(false);
    }
  }, []);

  const pickBackupFile = useCallback(async () => {
    try {
      setIsPickingFile(true);
      setStatusMessage(null);
      setErrorMessage(null);

      const picked = await DocumentPicker.getDocumentAsync({
        type: ["application/json", "text/plain", "*/*"],
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (picked.canceled || picked.assets.length === 0) {
        return;
      }

      const asset = picked.assets[0];
      const file = new File(asset.uri);
      const rawJson = await file.text();

      const validated = validateBackupPayload(rawJson);

      setPendingRestore({
        fileName: asset.name || "backup.json",
        rawJson,
        expensesCount: validated.data.expenses.length,
        fixedExpensesCount: validated.data.fixedExpenses.length,
      });
    } catch (err) {
      setErrorMessage(
        getFriendlyErrorMessage(
          err,
          "Não foi possível ler ou validar o arquivo selecionado.",
        ),
      );
    } finally {
      setIsPickingFile(false);
    }
  }, []);

  const cancelPendingRestore = useCallback(() => {
    setPendingRestore(null);
  }, []);

  const confirmRestore = useCallback(async () => {
    if (!pendingRestore) return;

    try {
      setIsRestoring(true);
      setStatusMessage(null);
      setErrorMessage(null);

      const result = await importFullBackupJson(pendingRestore.rawJson);
      setPendingRestore(null);
      setStatusMessage(
        `Backup restaurado com sucesso (${result.expensesCount} gastos e ${result.fixedExpensesCount} gastos fixos).`,
      );
    } catch (err) {
      setPendingRestore(null);
      setErrorMessage(
        getFriendlyErrorMessage(
          err,
          "Falha ao restaurar o backup. Seus dados anteriores foram preservados.",
        ),
      );
    } finally {
      setIsRestoring(false);
    }
  }, [pendingRestore]);

  return {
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
  };
}
