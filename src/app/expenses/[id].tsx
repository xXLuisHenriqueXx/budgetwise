import { useLocalSearchParams, useRouter, type Href } from "expo-router";
import { Copy, Repeat, Trash } from "iconsax-react-nativejs";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { CurrencyInput } from "@/components/expenses/CurrencyInput";
import { DateInput } from "@/components/expenses/DateInput";
import {
  Button,
  Card,
  Chip,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
} from "@/components/ui";
import { EXPENSE_TYPE } from "@/domain/constants/expense";
import type { Category, ExpenseWithCategory } from "@/domain/entities";
import type { IsoDateString, UpdateExpenseInput } from "@/domain/types";
import { useCatalog, useExpenseDetail } from "@/hooks";
import { usePreferences } from "@/providers/PreferencesProvider";
import { ValidationError } from "@/services/errors";
import { MAX_NOTES_LENGTH } from "@/services/validation";
import {
  EXPENSE_TYPE_LABELS,
  getCategoryColor,
  RADII,
  TABULAR_NUMS_STYLE,
} from "@/theme/tokens";
import {
  triggerSelectionHaptic,
  triggerSuccessHaptic,
  triggerWarningHaptic,
} from "@/utils/haptics";

interface ExpenseDetailFormProps {
  expense: ExpenseWithCategory;
  variableCategories: Category[];
  onSave: (input: UpdateExpenseInput) => Promise<ExpenseWithCategory>;
  onDelete: () => Promise<void>;
  onDuplicate: () => void;
  onManageFixed: () => void;
  onSuccessBack: () => void;
}

function ExpenseDetailForm({
  expense,
  variableCategories,
  onSave,
  onDelete,
  onDuplicate,
  onManageFixed,
  onSuccessBack,
}: ExpenseDetailFormProps) {
  const { theme } = usePreferences();
  const [title, setTitle] = useState(expense.title);
  const [amountCents, setAmountCents] = useState(expense.amountCents);
  const [categoryId, setCategoryId] = useState(expense.categoryId);
  const [expenseDate, setExpenseDate] = useState<IsoDateString>(
    expense.expenseDate,
  );
  const [notes, setNotes] = useState(expense.notes ?? "");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmDeleteVisible, setConfirmDeleteVisible] = useState(false);

  const isFixed = expense.type === EXPENSE_TYPE.FIXED;

  const clearFieldError = (field: string) => {
    setFieldErrors((current) => {
      if (!(field in current)) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  };

  const handleSave = async () => {
    try {
      setIsSaving(true);
      setFieldErrors({});
      setSubmitError(null);

      await onSave({
        title,
        amountCents,
        categoryId: isFixed ? undefined : categoryId,
        expenseDate,
        notes: notes.trim().length > 0 ? notes.trim() : null,
      });

      void triggerSuccessHaptic();
      onSuccessBack();
    } catch (err) {
      if (err instanceof ValidationError) {
        setFieldErrors(err.fieldErrors);
      } else {
        setSubmitError(
          err instanceof Error
            ? err.message
            : "Não foi possível salvar as alterações.",
        );
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    try {
      setIsDeleting(true);
      setSubmitError(null);
      await onDelete();
      setConfirmDeleteVisible(false);
      void triggerSuccessHaptic();
      onSuccessBack();
    } catch (err) {
      setConfirmDeleteVisible(false);
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Não foi possível excluir o gasto.",
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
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
          <View className="flex-row items-center justify-between px-0.5">
            <View
              className="rounded-full px-3 py-1"
              style={{ backgroundColor: theme.surfaceElevated }}
            >
              <Text
                className="text-xs font-semibold"
                style={{ color: theme.foreground }}
              >
                {EXPENSE_TYPE_LABELS[expense.type]}
              </Text>
            </View>
            {expense.billingMonth ? (
              <Text
                className="text-xs font-medium"
                style={[{ color: theme.mutedForeground }, TABULAR_NUMS_STYLE]}
              >
                Mês {expense.billingMonth}
              </Text>
            ) : null}
          </View>

          {isFixed ? (
            <View
              className="gap-y-3 p-4"
              style={{
                backgroundColor: theme.primarySoft,
                borderRadius: RADII.card,
              }}
            >
              <Text
                className="text-sm leading-5"
                style={{ color: theme.foreground }}
              >
                Este gasto faz parte de uma assinatura fixa. Alterar aqui muda
                apenas este mês e não mexe nos meses anteriores.
              </Text>
              <Button
                label="Gerenciar assinaturas"
                variant="outline"
                size="sm"
                onPress={onManageFixed}
              >
                <Repeat size={16} color={theme.primary} variant="Linear" />
              </Button>
            </View>
          ) : null}

          {submitError ? (
            <View
              className="px-4 py-3.5"
              style={{
                backgroundColor: theme.errorSoft,
                borderRadius: RADII.control,
              }}
            >
              <Text
                accessibilityRole="alert"
                className="text-sm font-medium"
                style={{ color: theme.error }}
              >
                {submitError}
              </Text>
            </View>
          ) : null}

          <Card className="gap-y-5">
            <CurrencyInput
              label="Valor"
              size="hero"
              amountCents={amountCents}
              onChangeAmountCents={(cents) => {
                setAmountCents(cents);
                clearFieldError("amountCents");
              }}
              enableCalculator
              error={fieldErrors.amountCents}
            />

            <Input
              label="Descrição"
              value={title}
              onChangeText={(val) => {
                setTitle(val);
                clearFieldError("title");
              }}
              error={fieldErrors.title}
            />

            {isFixed ? (
              <View className="gap-y-1.5">
                <Text
                  className="text-sm font-medium"
                  style={{ color: theme.foreground }}
                >
                  Categoria
                </Text>
                <View
                  className="min-h-12 justify-center border px-3.5"
                  style={{
                    backgroundColor: theme.background,
                    borderColor: theme.border,
                    borderRadius: RADII.control,
                  }}
                >
                  <Text
                    className="text-sm font-medium"
                    style={{ color: theme.mutedForeground }}
                  >
                    {expense.categoryName}
                  </Text>
                </View>
              </View>
            ) : (
              <View className="gap-y-2">
                <Text
                  className="text-sm font-medium"
                  style={{ color: theme.foreground }}
                >
                  Categoria
                </Text>
                <View className="flex-row flex-wrap gap-2">
                  {variableCategories.map((category, index) => (
                    <Chip
                      key={category.id}
                      label={category.name}
                      dotColor={getCategoryColor(category.id, index)}
                      selected={categoryId === category.id}
                      onPress={() => {
                        void triggerSelectionHaptic();
                        setCategoryId(category.id);
                        clearFieldError("categoryId");
                      }}
                    />
                  ))}
                </View>
                {fieldErrors.categoryId ? (
                  <Text
                    accessibilityLiveRegion="polite"
                    className="text-xs font-medium"
                    style={{ color: theme.error }}
                  >
                    {fieldErrors.categoryId}
                  </Text>
                ) : null}
              </View>
            )}

            <DateInput
              label="Data"
              value={expenseDate}
              onChange={(iso) => {
                setExpenseDate(iso);
                clearFieldError("expenseDate");
              }}
              error={fieldErrors.expenseDate}
            />

            <Input
              label="Observação (opcional)"
              value={notes}
              onChangeText={(val) => {
                setNotes(val);
                clearFieldError("notes");
              }}
              placeholder="Adicione detalhes se quiser"
              maxLength={MAX_NOTES_LENGTH}
              multiline
              numberOfLines={2}
              helperText={`${notes.length}/${MAX_NOTES_LENGTH}`}
              error={fieldErrors.notes}
            />
          </Card>

          <View className="gap-y-3 pt-1">
            <Button
              label="Salvar alterações"
              loading={isSaving}
              disabled={isDeleting}
              onPress={() => void handleSave()}
            />

            {!isFixed ? (
              <Button
                label="Duplicar gasto"
                variant="outline"
                disabled={isSaving || isDeleting}
                accessibilityLabel="Duplicar gasto"
                onPress={() => {
                  void triggerSelectionHaptic();
                  onDuplicate();
                }}
              >
                <Copy size={18} color={theme.primary} variant="Linear" />
              </Button>
            ) : null}
          </View>

          <View
            className="mt-3 gap-y-2.5 border-t pt-5"
            style={{ borderColor: theme.border }}
          >
            <Button
              label="Excluir gasto"
              variant="destructiveSoft"
              disabled={isSaving || isDeleting}
              onPress={() => {
                void triggerWarningHaptic();
                setConfirmDeleteVisible(true);
              }}
            >
              <Trash size={18} color={theme.error} variant="Linear" />
            </Button>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <ConfirmDialog
        visible={confirmDeleteVisible}
        title="Excluir este gasto?"
        description={
          isFixed
            ? "Ele será removido apenas deste mês e não aparecerá novamente neste período."
            : "Ele será removido permanentemente deste mês."
        }
        confirmLabel="Excluir"
        cancelLabel="Cancelar"
        destructive
        loading={isDeleting}
        onCancel={() => setConfirmDeleteVisible(false)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </>
  );
}

export default function ExpenseDetailScreen() {
  const router = useRouter();
  const { theme } = usePreferences();
  const params = useLocalSearchParams<{ id?: string }>();
  const expenseId = typeof params.id === "string" ? params.id : "";

  const { expense, isLoading, isNotFound, error, refresh, save, remove } =
    useExpenseDetail(expenseId);
  const { variableCategories } = useCatalog();

  if (isLoading) {
    return (
      <SafeAreaView
        style={{ flex: 1, backgroundColor: theme.background }}
        edges={["bottom"]}
      >
        <LoadingState message="Carregando detalhes do gasto..." />
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView
        style={{ flex: 1, padding: 16, backgroundColor: theme.background }}
        edges={["bottom"]}
      >
        <ErrorState
          title="Erro ao carregar gasto"
          message={error.message}
          onRetry={() => void refresh()}
        />
      </SafeAreaView>
    );
  }

  if (isNotFound || !expense) {
    return (
      <SafeAreaView
        style={{ flex: 1, padding: 16, backgroundColor: theme.background }}
        edges={["bottom"]}
      >
        <EmptyState
          title="Gasto não encontrado"
          description="Este registro pode ter sido excluído ou não está mais disponível."
          actionLabel="Voltar ao dashboard"
          onAction={() => router.back()}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: theme.background }}
      edges={["bottom"]}
    >
      <ExpenseDetailForm
        key={`${expense.id}-${expense.updatedAt}`}
        expense={expense}
        variableCategories={variableCategories}
        onSave={save}
        onDelete={remove}
        onDuplicate={() =>
          router.push({
            pathname: "/expenses/add",
            params: {
              mode: "variable",
              title: expense.title,
              amountCents: String(expense.amountCents),
              categoryId: expense.categoryId,
              duplicated: "1",
            },
          } as unknown as Href)
        }
        onManageFixed={() => router.push("/fixed-expenses" as Href)}
        onSuccessBack={() => router.back()}
      />
    </SafeAreaView>
  );
}
