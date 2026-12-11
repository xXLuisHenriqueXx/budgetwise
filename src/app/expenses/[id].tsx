import { useLocalSearchParams, useRouter, type Href } from "expo-router";
import { Copy, Repeat } from "iconsax-react-nativejs";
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
import { ValidationError } from "@/services/errors";
import { COLORS, EXPENSE_TYPE_LABELS, getCategoryColor } from "@/theme/tokens";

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
  const [title, setTitle] = useState(expense.title);
  const [amountCents, setAmountCents] = useState(expense.amountCents);
  const [categoryId, setCategoryId] = useState(expense.categoryId);
  const [expenseDate, setExpenseDate] = useState<IsoDateString>(
    expense.expenseDate,
  );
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
      });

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
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }}
          keyboardShouldPersistTaps="handled"
        >
          <View className="flex-row items-center justify-between">
            <Text className="text-sm font-medium text-foreground/70">
              Tipo: {EXPENSE_TYPE_LABELS[expense.type]}
            </Text>
            {expense.billingMonth ? (
              <Text className="text-xs font-medium text-foreground/60">
                Referência: {expense.billingMonth}
              </Text>
            ) : null}
          </View>

          {isFixed ? (
            <Card className="gap-y-3 border-primary/40 bg-primary/10">
              <Text className="text-sm leading-5 text-foreground">
                Este lançamento é uma ocorrência mensal de um gasto fixo.
                Alterações feitas aqui afetam somente este mês e não modificam
                meses anteriores nem a assinatura recorrente.
              </Text>
              <Button
                label="Gerenciar assinatura recorrente"
                variant="outline"
                size="sm"
                onPress={onManageFixed}
              >
                <Repeat size={16} color={COLORS.primary} variant="Linear" />
              </Button>
            </Card>
          ) : null}

          {submitError ? (
            <Card className="border-error/40 bg-error/10 py-3.5">
              <Text
                accessibilityRole="alert"
                className="text-sm font-medium text-error"
              >
                {submitError}
              </Text>
            </Card>
          ) : null}

          <Card className="gap-y-5">
            <Input
              label="Título"
              value={title}
              onChangeText={(val) => {
                setTitle(val);
                clearFieldError("title");
              }}
              error={fieldErrors.title}
            />

            <CurrencyInput
              label="Valor"
              amountCents={amountCents}
              onChangeAmountCents={(cents) => {
                setAmountCents(cents);
                clearFieldError("amountCents");
              }}
              error={fieldErrors.amountCents}
            />

            {isFixed ? (
              <View className="gap-y-1.5">
                <Text className="text-sm font-medium text-foreground">
                  Categoria
                </Text>
                <View className="min-h-12 justify-center rounded-2xl border border-foreground/10 bg-background/60 px-3.5">
                  <Text className="text-sm font-medium text-foreground/80">
                    {expense.categoryName} (somente leitura)
                  </Text>
                </View>
              </View>
            ) : (
              <View className="gap-y-2">
                <Text className="text-sm font-medium text-foreground">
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
                        setCategoryId(category.id);
                        clearFieldError("categoryId");
                      }}
                    />
                  ))}
                </View>
                {fieldErrors.categoryId ? (
                  <Text
                    accessibilityLiveRegion="polite"
                    className="text-xs font-medium text-error"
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
                onPress={onDuplicate}
              >
                <Copy size={18} color={COLORS.primary} variant="Linear" />
              </Button>
            ) : null}

            <Button
              label="Excluir gasto"
              variant="destructive"
              disabled={isSaving || isDeleting}
              onPress={() => setConfirmDeleteVisible(true)}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <ConfirmDialog
        visible={confirmDeleteVisible}
        title="Excluir gasto?"
        description={
          isFixed
            ? "Esta ocorrência será removida apenas deste mês e não será recriada automaticamente ao reabrir este período."
            : "Esta ação remove o gasto permanentemente do histórico mensal."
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
  const params = useLocalSearchParams<{ id?: string }>();
  const expenseId = typeof params.id === "string" ? params.id : "";

  const { expense, isLoading, isNotFound, error, refresh, save, remove } =
    useExpenseDetail(expenseId);
  const { variableCategories } = useCatalog();

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-background" edges={["bottom"]}>
        <LoadingState message="Carregando detalhes do gasto..." />
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView className="flex-1 bg-background p-4" edges={["bottom"]}>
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
      <SafeAreaView className="flex-1 bg-background p-4" edges={["bottom"]}>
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
    <SafeAreaView className="flex-1 bg-background" edges={["bottom"]}>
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
