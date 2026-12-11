import { useRouter, type Href } from "expo-router";
import { Add, Repeat } from "iconsax-react-nativejs";
import { useMemo, useState } from "react";
import {
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Switch,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { CurrencyInput } from "@/components/expenses/CurrencyInput";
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
import type {
  Category,
  FixedExpenseWithDetails,
  Plan,
} from "@/domain/entities";
import type { UpdateFixedExpenseInput } from "@/domain/types";
import { useCatalog, useFixedExpenses } from "@/hooks";
import { cn } from "@/lib/utils";
import { usePreferences } from "@/providers/PreferencesProvider";
import { ValidationError } from "@/services/errors";
import { getCategoryColor } from "@/theme/tokens";
import { formatCurrency } from "@/utils/currency";
import { formatDisplayDate } from "@/utils/dates";

const CUSTOM_ALLOWED_CATEGORY_NAMES = new Set([
  "Assinaturas",
  "Contas de consumo",
]);

interface EditFixedExpenseModalProps {
  rule: FixedExpenseWithDetails;
  plans: Plan[];
  isLoadingPlans: boolean;
  customAllowedCategories: Category[];
  onClose: () => void;
  onSubmit: (id: string, input: UpdateFixedExpenseInput) => Promise<void>;
}

function EditFixedExpenseModal({
  rule,
  plans,
  isLoadingPlans,
  customAllowedCategories,
  onClose,
  onSubmit,
}: EditFixedExpenseModalProps) {
  const { theme } = usePreferences();
  const [planId, setPlanId] = useState<string | null>(rule.planId);
  const [customTitle, setCustomTitle] = useState(rule.customTitle ?? "");
  const [categoryId, setCategoryId] = useState(rule.categoryId);
  const [amountCents, setAmountCents] = useState(rule.amountCents);
  const [applyToCurrentMonth, setApplyToCurrentMonth] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const clearFieldError = (field: string) => {
    setFieldErrors((current) => {
      if (!(field in current)) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  };

  const handleSelectPlan = (plan: Plan) => {
    setPlanId(plan.id);
    setAmountCents(plan.defaultAmountCents);
    clearFieldError("planId");
    clearFieldError("amountCents");
  };

  const handleSave = async () => {
    try {
      setIsSaving(true);
      setFieldErrors({});
      setSubmitError(null);

      await onSubmit(rule.id, {
        planId: rule.serviceIsCustom ? null : planId,
        customTitle: rule.serviceIsCustom ? customTitle : undefined,
        categoryId: rule.serviceIsCustom ? categoryId : undefined,
        amountCents,
        applyToCurrentMonth,
      });

      onClose();
    } catch (err) {
      if (err instanceof ValidationError) {
        setFieldErrors(err.fieldErrors);
      } else {
        setSubmitError(
          err instanceof Error
            ? err.message
            : "Não foi possível atualizar o gasto fixo.",
        );
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View
        className="flex-1 justify-end"
        style={{ backgroundColor: theme.overlay }}
      >
        <Pressable
          className="flex-1"
          onPress={isSaving ? undefined : onClose}
          accessibilityRole="button"
          accessibilityLabel="Fechar edição de gasto fixo"
        />

        <View
          className="max-h-[85%] rounded-t-3xl border-t p-5"
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.border,
          }}
          accessibilityViewIsModal
        >
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ gap: 16, paddingBottom: 16 }}
            keyboardShouldPersistTaps="handled"
          >
            <View className="gap-y-1">
              <Text
                className="text-xl font-bold"
                style={{ color: theme.foreground }}
              >
                Editar gasto fixo
              </Text>
              <Text
                className="text-sm"
                style={{ color: theme.mutedForeground }}
              >
                {rule.serviceIsCustom
                  ? rule.customTitle || rule.serviceName
                  : rule.serviceName}
              </Text>
            </View>

            <View
              className="rounded-2xl border p-3.5"
              style={{
                backgroundColor: theme.primarySoft,
                borderColor: theme.primary,
              }}
            >
              <Text
                className="text-xs leading-5"
                style={{ color: theme.foreground }}
              >
                Ocorrências de meses anteriores já registradas no histórico não
                serão alteradas.
              </Text>
            </View>

            {submitError ? (
              <Text
                accessibilityRole="alert"
                className="text-sm font-medium"
                style={{ color: theme.error }}
              >
                {submitError}
              </Text>
            ) : null}

            {rule.serviceIsCustom ? (
              <>
                <Input
                  label="Título do serviço"
                  value={customTitle}
                  onChangeText={(val) => {
                    setCustomTitle(val);
                    clearFieldError("customTitle");
                  }}
                  error={fieldErrors.customTitle}
                />

                <View className="gap-y-2">
                  <Text
                    className="text-sm font-medium"
                    style={{ color: theme.foreground }}
                  >
                    Categoria
                  </Text>
                  <View className="flex-row flex-wrap gap-2">
                    {customAllowedCategories.map((category, index) => (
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
                      className="text-xs font-medium"
                      style={{ color: theme.error }}
                    >
                      {fieldErrors.categoryId}
                    </Text>
                  ) : null}
                </View>
              </>
            ) : (
              <View className="gap-y-2">
                <Text
                  className="text-sm font-medium"
                  style={{ color: theme.foreground }}
                >
                  Plano
                </Text>
                {isLoadingPlans ? (
                  <LoadingState message="Carregando planos..." />
                ) : (
                  <View className="flex-row flex-wrap gap-2">
                    {plans.map((plan) => (
                      <Chip
                        key={plan.id}
                        label={`${plan.name} · ${formatCurrency(plan.defaultAmountCents)}`}
                        selected={planId === plan.id}
                        onPress={() => handleSelectPlan(plan)}
                      />
                    ))}
                  </View>
                )}
                {fieldErrors.planId ? (
                  <Text
                    className="text-xs font-medium"
                    style={{ color: theme.error }}
                  >
                    {fieldErrors.planId}
                  </Text>
                ) : null}
              </View>
            )}

            <CurrencyInput
              label="Valor mensal"
              amountCents={amountCents}
              onChangeAmountCents={(cents) => {
                setAmountCents(cents);
                clearFieldError("amountCents");
              }}
              error={fieldErrors.amountCents}
            />

            <View
              className="flex-row items-center justify-between gap-x-3 rounded-2xl border px-4 py-3"
              style={{
                backgroundColor: theme.background,
                borderColor: theme.border,
              }}
            >
              <View className="flex-1 gap-y-0.5">
                <Text
                  className="text-sm font-medium"
                  style={{ color: theme.foreground }}
                >
                  Aplicar ao mês atual
                </Text>
                <Text
                  className="text-xs"
                  style={{ color: theme.mutedForeground }}
                >
                  Atualiza também o lançamento já gerado para o mês corrente.
                </Text>
              </View>
              <Switch
                value={applyToCurrentMonth}
                onValueChange={setApplyToCurrentMonth}
                accessibilityLabel="Aplicar novo valor também à ocorrência do mês atual"
                trackColor={{
                  false: theme.surfaceElevated,
                  true: theme.primary,
                }}
                thumbColor={theme.primaryForeground}
              />
            </View>

            <View className="flex-row gap-x-3 pt-1">
              <Button
                label="Cancelar"
                variant="outline"
                size="sm"
                disabled={isSaving}
                onPress={onClose}
                className="flex-1"
              />
              <Button
                label="Salvar"
                size="sm"
                loading={isSaving}
                onPress={() => void handleSave()}
                className="flex-1"
              />
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

interface FixedExpenseCardProps {
  rule: FixedExpenseWithDetails;
  onEdit: (rule: FixedExpenseWithDetails) => void;
  onRequestToggle: (rule: FixedExpenseWithDetails) => void;
}

function FixedExpenseCard({
  rule,
  onEdit,
  onRequestToggle,
}: FixedExpenseCardProps) {
  const { theme, maskCurrency } = usePreferences();
  const displayName = rule.serviceIsCustom
    ? rule.customTitle || rule.serviceName
    : rule.serviceName;
  const categoryColor = getCategoryColor(rule.categoryId);

  return (
    <Card className={cn("gap-y-3.5", !rule.active && "opacity-75")}>
      <View className="flex-row items-start justify-between gap-x-3">
        <View className="flex-1 gap-y-1">
          <View className="flex-row items-center gap-x-2">
            <View
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: categoryColor }}
            />
            <Text
              numberOfLines={1}
              className="flex-1 text-base font-bold"
              style={{ color: theme.foreground }}
            >
              {displayName}
            </Text>
          </View>

          <Text className="text-xs" style={{ color: theme.mutedForeground }}>
            {rule.planName
              ? `${rule.planName} · ${rule.categoryName}`
              : rule.categoryName}
          </Text>
        </View>

        <View
          className="rounded-full px-2.5 py-1"
          style={{
            backgroundColor: rule.active
              ? theme.successSoft
              : theme.surfaceElevated,
          }}
        >
          <Text
            className="text-xs font-semibold"
            style={{
              color: rule.active ? theme.success : theme.mutedForeground,
            }}
          >
            {rule.active ? "Ativa" : "Inativa"}
          </Text>
        </View>
      </View>

      <View className="flex-row items-baseline justify-between">
        <Text
          className="text-2xl font-bold"
          style={{ color: theme.foreground }}
        >
          {maskCurrency(formatCurrency(rule.amountCents))}
          <Text
            className="text-xs font-normal"
            style={{ color: theme.mutedForeground }}
          >
            /mês
          </Text>
        </Text>

        <View className="items-end gap-y-0.5">
          <Text className="text-xs" style={{ color: theme.mutedForeground }}>
            Início: {formatDisplayDate(rule.startDate)}
          </Text>
          {!rule.active && rule.endDate ? (
            <Text className="text-xs" style={{ color: theme.mutedForeground }}>
              Pausada em: {formatDisplayDate(rule.endDate)}
            </Text>
          ) : null}
        </View>
      </View>

      <View className="flex-row gap-x-2.5 pt-1">
        <Button
          label="Editar"
          variant="outline"
          size="sm"
          onPress={() => onEdit(rule)}
          className="flex-1"
        />
        <Button
          label={rule.active ? "Pausar" : "Reativar"}
          variant={rule.active ? "outline" : "default"}
          size="sm"
          onPress={() => onRequestToggle(rule)}
          className="flex-1"
          style={
            rule.active
              ? {
                  backgroundColor: theme.errorSoft,
                  borderColor: theme.error,
                }
              : undefined
          }
        />
      </View>
    </Card>
  );
}

export default function FixedExpensesScreen() {
  const router = useRouter();
  const { theme } = usePreferences();
  const { fixedExpenses, isLoading, error, refresh, updateRule, toggleStatus } =
    useFixedExpenses();
  const { categories, loadPlansForService } = useCatalog();

  const [editingRule, setEditingRule] =
    useState<FixedExpenseWithDetails | null>(null);
  const [editingPlans, setEditingPlans] = useState<Plan[]>([]);
  const [isLoadingEditPlans, setIsLoadingEditPlans] = useState(false);

  const [toggleTarget, setToggleTarget] =
    useState<FixedExpenseWithDetails | null>(null);
  const [isToggling, setIsToggling] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const customAllowedCategories = useMemo(
    () =>
      categories.filter((cat) => CUSTOM_ALLOWED_CATEGORY_NAMES.has(cat.name)),
    [categories],
  );

  const activeRules = useMemo(
    () => fixedExpenses.filter((item) => item.active),
    [fixedExpenses],
  );
  const inactiveRules = useMemo(
    () => fixedExpenses.filter((item) => !item.active),
    [fixedExpenses],
  );

  const handleOpenEdit = async (rule: FixedExpenseWithDetails) => {
    setActionError(null);
    setEditingRule(rule);
    setEditingPlans([]);

    if (rule.serviceIsCustom) {
      return;
    }

    try {
      setIsLoadingEditPlans(true);
      const plans = await loadPlansForService(rule.serviceId);
      setEditingPlans(plans);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Não foi possível carregar os planos do serviço.",
      );
    } finally {
      setIsLoadingEditPlans(false);
    }
  };

  const handleConfirmToggle = async () => {
    if (!toggleTarget) return;

    try {
      setIsToggling(true);
      setActionError(null);
      await toggleStatus(toggleTarget.id, !toggleTarget.active);
      setToggleTarget(null);
    } catch (err) {
      setToggleTarget(null);
      setActionError(
        err instanceof Error
          ? err.message
          : "Não foi possível atualizar o status do gasto fixo.",
      );
    } finally {
      setIsToggling(false);
    }
  };

  const handleOpenAddFixed = () => {
    router.push("/expenses/add?mode=fixed" as Href);
  };

  if (isLoading && fixedExpenses.length === 0) {
    return (
      <SafeAreaView
        className="flex-1"
        style={{ backgroundColor: theme.background }}
        edges={["bottom"]}
      >
        <LoadingState message="Carregando gastos fixos..." />
      </SafeAreaView>
    );
  }

  if (error && fixedExpenses.length === 0) {
    return (
      <SafeAreaView
        className="flex-1 p-4"
        style={{ backgroundColor: theme.background }}
        edges={["bottom"]}
      >
        <ErrorState
          title="Erro ao carregar gastos fixos"
          message={error.message}
          onRetry={() => void refresh()}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      className="flex-1"
      style={{ backgroundColor: theme.background }}
      edges={["bottom"]}
    >
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 100 }}
        refreshControl={
          <RefreshControl
            refreshing={isLoading && fixedExpenses.length > 0}
            onRefresh={() => void refresh()}
            tintColor={theme.primary}
            colors={[theme.primary]}
          />
        }
      >
        {actionError ? (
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
              {actionError}
            </Text>
          </Card>
        ) : null}

        {fixedExpenses.length === 0 ? (
          <EmptyState
            title="Nenhum gasto fixo cadastrado"
            description="Cadastre suas assinaturas e contas recorrentes para gerar lançamentos mensais automaticamente."
            icon={<Repeat size={36} color={theme.primary} variant="Bulk" />}
            actionLabel="Cadastrar gasto fixo"
            onAction={handleOpenAddFixed}
          />
        ) : (
          <>
            <View className="gap-y-3">
              <Text
                className="text-sm font-semibold uppercase tracking-wide"
                style={{ color: theme.mutedForeground }}
              >
                Ativas ({activeRules.length})
              </Text>
              {activeRules.length === 0 ? (
                <Text
                  className="text-sm"
                  style={{ color: theme.mutedForeground }}
                >
                  Nenhuma assinatura ativa no momento.
                </Text>
              ) : (
                activeRules.map((rule) => (
                  <FixedExpenseCard
                    key={rule.id}
                    rule={rule}
                    onEdit={(selected) => void handleOpenEdit(selected)}
                    onRequestToggle={setToggleTarget}
                  />
                ))
              )}
            </View>

            {inactiveRules.length > 0 ? (
              <View className="gap-y-3 pt-2">
                <Text
                  className="text-sm font-semibold uppercase tracking-wide"
                  style={{ color: theme.mutedForeground }}
                >
                  Inativas ({inactiveRules.length})
                </Text>
                {inactiveRules.map((rule) => (
                  <FixedExpenseCard
                    key={rule.id}
                    rule={rule}
                    onEdit={(selected) => void handleOpenEdit(selected)}
                    onRequestToggle={setToggleTarget}
                  />
                ))}
              </View>
            ) : null}
          </>
        )}
      </ScrollView>

      <View className="absolute bottom-4 left-4 right-4">
        <Button
          label="Novo gasto fixo"
          onPress={handleOpenAddFixed}
          accessibilityLabel="Cadastrar novo gasto fixo"
        >
          <Add size={20} color={theme.primaryForeground} variant="Linear" />
        </Button>
      </View>

      {editingRule ? (
        <EditFixedExpenseModal
          key={`${editingRule.id}-${editingRule.updatedAt}`}
          rule={editingRule}
          plans={editingPlans}
          isLoadingPlans={isLoadingEditPlans}
          customAllowedCategories={customAllowedCategories}
          onClose={() => setEditingRule(null)}
          onSubmit={updateRule}
        />
      ) : null}

      <ConfirmDialog
        visible={toggleTarget !== null}
        title={
          toggleTarget?.active
            ? "Pausar gasto fixo?"
            : "Reativar gasto fixo?"
        }
        description={
          toggleTarget?.active
            ? "Os meses anteriores permanecem intactos no histórico, mas novos lançamentos não serão gerados nos próximos meses."
            : "Este gasto voltará a ser gerado automaticamente nos próximos meses."
        }
        confirmLabel={toggleTarget?.active ? "Pausar" : "Reativar"}
        cancelLabel="Cancelar"
        destructive={Boolean(toggleTarget?.active)}
        loading={isToggling}
        onCancel={() => setToggleTarget(null)}
        onConfirm={() => void handleConfirmToggle()}
      />
    </SafeAreaView>
  );
}
