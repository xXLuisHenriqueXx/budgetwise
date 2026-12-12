import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo, useState } from "react";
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
  ErrorState,
  Input,
  LoadingState,
} from "@/components/ui";
import { EXPENSE_TYPE, type ExpenseType } from "@/domain/constants/expense";
import type { Plan, Service } from "@/domain/entities";
import type {
  FrequentVariableExpense,
  IsoDateString,
  YearMonth,
} from "@/domain/types";
import {
  useCatalog,
  useCreateExpense,
  useFrequentExpenses,
} from "@/hooks";
import { usePreferences } from "@/providers/PreferencesProvider";
import { MAX_NOTES_LENGTH } from "@/services/validation";
import { getCategoryColor, RADII } from "@/theme/tokens";
import { formatCurrency } from "@/utils/currency";
import { getCurrentYearMonth, getTodayIsoDate } from "@/utils/dates";
import {
  triggerSelectionHaptic,
  triggerSuccessHaptic,
} from "@/utils/haptics";

const YEAR_MONTH_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;
const CUSTOM_ALLOWED_CATEGORY_NAMES = new Set([
  "Assinaturas",
  "Contas de consumo",
]);

function resolveInitialDate(yearMonthParam?: string): IsoDateString {
  if (
    yearMonthParam &&
    YEAR_MONTH_REGEX.test(yearMonthParam) &&
    yearMonthParam !== getCurrentYearMonth()
  ) {
    return `${yearMonthParam}-01`;
  }
  return getTodayIsoDate();
}

export default function AddExpenseScreen() {
  const router = useRouter();
  const { theme } = usePreferences();
  const params = useLocalSearchParams<{
    yearMonth?: string;
    mode?: string;
    title?: string;
    amountCents?: string;
    categoryId?: string;
    duplicated?: string;
  }>();
  const isDuplicated = params.duplicated === "1";
  const parsedPrefillAmount = useMemo(() => {
    if (!params.amountCents) return 0;
    const n = Number.parseInt(params.amountCents, 10);
    return Number.isSafeInteger(n) && n > 0 ? n : 0;
  }, [params.amountCents]);
  const initialDate = useMemo(
    () =>
      isDuplicated ? getTodayIsoDate() : resolveInitialDate(params.yearMonth),
    [isDuplicated, params.yearMonth],
  );
  const referenceYearMonth: YearMonth | undefined =
    params.yearMonth && YEAR_MONTH_REGEX.test(params.yearMonth)
      ? params.yearMonth
      : undefined;

  const {
    categories,
    variableCategories,
    services,
    isLoading: isLoadingCatalog,
    error: catalogError,
    loadPlansForService,
  } = useCatalog();

  const { items: frequentExpenses } = useFrequentExpenses(6);

  const {
    isSubmitting,
    fieldErrors,
    submitError,
    clearFieldError,
    resetErrors,
    submitVariable,
    submitFixed,
  } = useCreateExpense();

  const [expenseType, setExpenseType] = useState<ExpenseType>(
    params.mode === "fixed" ? EXPENSE_TYPE.FIXED : EXPENSE_TYPE.VARIABLE,
  );

  // Variable form state
  const [title, setTitle] = useState(params.title ?? "");
  const [variableAmountCents, setVariableAmountCents] =
    useState(parsedPrefillAmount);
  const [variableCategoryId, setVariableCategoryId] = useState<string>(
    params.categoryId ?? "",
  );
  const [expenseDate, setExpenseDate] = useState<IsoDateString>(initialDate);
  const [notes, setNotes] = useState("");
  const [appliedShortcutLabel, setAppliedShortcutLabel] = useState<
    string | null
  >(null);

  // Fixed form state
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [servicePlans, setServicePlans] = useState<Plan[]>([]);
  const [isLoadingPlans, setIsLoadingPlans] = useState(false);
  const [plansError, setPlansError] = useState<string | null>(null);
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [customTitle, setCustomTitle] = useState("");
  const [customCategoryId, setCustomCategoryId] = useState<string>("");
  const [fixedAmountCents, setFixedAmountCents] = useState(0);
  const [startDate, setStartDate] = useState<IsoDateString>(initialDate);

  const customAllowedCategories = useMemo(
    () =>
      categories.filter((cat) => CUSTOM_ALLOWED_CATEGORY_NAMES.has(cat.name)),
    [categories],
  );

  const selectedServiceCategoryName = useMemo(() => {
    if (!selectedService) return "";
    return (
      categories.find((cat) => cat.id === selectedService.categoryId)?.name ??
      "Sistema"
    );
  }, [categories, selectedService]);

  const handleSelectMode = (nextType: ExpenseType) => {
    void triggerSelectionHaptic();
    setExpenseType(nextType);
    setAppliedShortcutLabel(null);
    resetErrors();
  };

  const handleApplyFrequentShortcut = (item: FrequentVariableExpense) => {
    void triggerSelectionHaptic();
    setTitle(item.title);
    setVariableCategoryId(item.categoryId);
    setVariableAmountCents(item.lastAmountCents);
    setAppliedShortcutLabel(item.title);
    clearFieldError("title");
    clearFieldError("categoryId");
    clearFieldError("amountCents");
  };

  const handleSelectService = async (service: Service) => {
    void triggerSelectionHaptic();
    setSelectedService(service);
    setSelectedPlanId(null);
    setServicePlans([]);
    setPlansError(null);
    clearFieldError("serviceId");
    clearFieldError("planId");
    clearFieldError("categoryId");

    if (service.isCustom) {
      setCustomCategoryId(service.categoryId);
      setFixedAmountCents(0);
      return;
    }

    try {
      setIsLoadingPlans(true);
      const plans = await loadPlansForService(service.id);
      setServicePlans(plans);
      if (plans.length > 0) {
        setSelectedPlanId(plans[0].id);
        setFixedAmountCents(plans[0].defaultAmountCents);
      } else {
        setFixedAmountCents(0);
      }
    } catch (err) {
      setPlansError(
        err instanceof Error
          ? err.message
          : "Não foi possível carregar os planos deste serviço.",
      );
    } finally {
      setIsLoadingPlans(false);
    }
  };

  const handleSelectPlan = (plan: Plan) => {
    void triggerSelectionHaptic();
    setSelectedPlanId(plan.id);
    setFixedAmountCents(plan.defaultAmountCents);
    clearFieldError("planId");
    clearFieldError("amountCents");
  };

  const handleSubmit = async () => {
    if (expenseType === EXPENSE_TYPE.VARIABLE) {
      const ok = await submitVariable({
        title,
        amountCents: variableAmountCents,
        categoryId: variableCategoryId,
        expenseDate,
        notes: notes.trim().length > 0 ? notes.trim() : null,
      });
      if (ok) {
        void triggerSuccessHaptic();
        router.back();
      }
      return;
    }

    const ok = await submitFixed(
      {
        serviceId: selectedService?.id ?? "",
        planId: selectedService?.isCustom ? null : selectedPlanId,
        customTitle: selectedService?.isCustom ? customTitle : null,
        categoryId: selectedService?.isCustom
          ? customCategoryId || selectedService.categoryId
          : selectedService?.categoryId,
        amountCents: fixedAmountCents,
        startDate,
      },
      referenceYearMonth,
    );
    if (ok) {
      void triggerSuccessHaptic();
      router.back();
    }
  };

  if (isLoadingCatalog) {
    return (
      <SafeAreaView
        style={{ flex: 1, backgroundColor: theme.background }}
        edges={["bottom"]}
      >
        <LoadingState message="Carregando categorias e catálogo..." />
      </SafeAreaView>
    );
  }

  if (catalogError) {
    return (
      <SafeAreaView
        style={{ flex: 1, padding: 16, backgroundColor: theme.background }}
        edges={["bottom"]}
      >
        <ErrorState
          title="Erro ao carregar dados"
          message={catalogError.message}
          retryLabel="Voltar"
          onRetry={() => router.back()}
        />
      </SafeAreaView>
    );
  }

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
            paddingBottom: 28,
            flexGrow: 1,
          }}
          keyboardShouldPersistTaps="handled"
        >
          <View className="flex-row gap-x-2.5">
            <Chip
              label="Dia a dia"
              selected={expenseType === EXPENSE_TYPE.VARIABLE}
              onPress={() => handleSelectMode(EXPENSE_TYPE.VARIABLE)}
              className="flex-1"
            />
            <Chip
              label="Fixo / Assinatura"
              selected={expenseType === EXPENSE_TYPE.FIXED}
              onPress={() => handleSelectMode(EXPENSE_TYPE.FIXED)}
              className="flex-1"
            />
          </View>

          {isDuplicated ? (
            <View
              className="px-4 py-3.5"
              style={{
                backgroundColor: theme.primarySoft,
                borderRadius: RADII.control,
              }}
            >
              <Text
                className="text-sm leading-5"
                style={{ color: theme.foreground }}
              >
                Gasto copiado com a data de hoje. Confira o valor ou a categoria
                e toque em salvar.
              </Text>
            </View>
          ) : null}

          {appliedShortcutLabel ? (
            <View
              className="px-4 py-3"
              style={{
                backgroundColor: theme.successSoft,
                borderRadius: RADII.control,
              }}
            >
              <Text
                accessibilityLiveRegion="polite"
                className="text-xs font-medium"
                style={{ color: theme.success }}
              >
                Preenchido com &ldquo;{appliedShortcutLabel}&rdquo;. Ajuste o
                que precisar e salve.
              </Text>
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

          {expenseType === EXPENSE_TYPE.VARIABLE ? (
            <Card className="gap-y-5">
              <CurrencyInput
                label="Valor"
                size="hero"
                amountCents={variableAmountCents}
                onChangeAmountCents={(cents) => {
                  setVariableAmountCents(cents);
                  clearFieldError("amountCents");
                }}
                enableCalculator
                error={fieldErrors.amountCents}
              />

              {frequentExpenses.length > 0 ? (
                <View className="gap-y-2">
                  <Text
                    className="text-sm font-medium"
                    style={{ color: theme.foreground }}
                  >
                    Mais usados
                  </Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 8 }}
                  >
                    {frequentExpenses.map((item) => (
                      <Chip
                        key={`${item.categoryId}-${item.title}`}
                        label={`${item.title} · ${formatCurrency(item.lastAmountCents)}`}
                        dotColor={getCategoryColor(item.categoryId)}
                        selected={
                          appliedShortcutLabel === item.title &&
                          variableCategoryId === item.categoryId
                        }
                        onPress={() => handleApplyFrequentShortcut(item)}
                      />
                    ))}
                  </ScrollView>
                </View>
              ) : null}

              <Input
                label="Descrição"
                value={title}
                onChangeText={(val) => {
                  setTitle(val);
                  clearFieldError("title");
                }}
                placeholder="Ex.: Supermercado da semana"
                error={fieldErrors.title}
                returnKeyType="next"
              />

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
                      selected={variableCategoryId === category.id}
                      onPress={() => {
                        void triggerSelectionHaptic();
                        setVariableCategoryId(category.id);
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
                placeholder="Ex.: Compras para o churrasco, dividido em 2"
                maxLength={MAX_NOTES_LENGTH}
                multiline
                numberOfLines={2}
                helperText={`${notes.length}/${MAX_NOTES_LENGTH}`}
                error={fieldErrors.notes}
              />
            </Card>
          ) : (
            <Card className="gap-y-5">
              <View className="gap-y-2">
                <Text
                  className="text-sm font-medium"
                  style={{ color: theme.foreground }}
                >
                  Serviço
                </Text>
                <View className="flex-row flex-wrap gap-2">
                  {services.map((service) => (
                    <Chip
                      key={service.id}
                      label={service.name}
                      selected={selectedService?.id === service.id}
                      onPress={() => void handleSelectService(service)}
                    />
                  ))}
                </View>
                {fieldErrors.serviceId ? (
                  <Text
                    accessibilityLiveRegion="polite"
                    className="text-xs font-medium"
                    style={{ color: theme.error }}
                  >
                    {fieldErrors.serviceId}
                  </Text>
                ) : null}
              </View>

              {selectedService && !selectedService.isCustom ? (
                <>
                  <View className="gap-y-2">
                    <Text
                      className="text-sm font-medium"
                      style={{ color: theme.foreground }}
                    >
                      Plano
                    </Text>
                    {isLoadingPlans ? (
                      <LoadingState message="Carregando planos..." />
                    ) : plansError ? (
                      <Text
                        className="text-xs font-medium"
                        style={{ color: theme.error }}
                      >
                        {plansError}
                      </Text>
                    ) : (
                      <View className="flex-row flex-wrap gap-2">
                        {servicePlans.map((plan) => (
                          <Chip
                            key={plan.id}
                            label={`${plan.name} · ${formatCurrency(plan.defaultAmountCents)}`}
                            selected={selectedPlanId === plan.id}
                            onPress={() => handleSelectPlan(plan)}
                          />
                        ))}
                      </View>
                    )}
                    {fieldErrors.planId ? (
                      <Text
                        accessibilityLiveRegion="polite"
                        className="text-xs font-medium"
                        style={{ color: theme.error }}
                      >
                        {fieldErrors.planId}
                      </Text>
                    ) : null}
                  </View>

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
                        {selectedServiceCategoryName}
                      </Text>
                    </View>
                  </View>
                </>
              ) : null}

              {selectedService?.isCustom ? (
                <>
                  <Input
                    label="Nome da conta ou assinatura"
                    value={customTitle}
                    onChangeText={(val) => {
                      setCustomTitle(val);
                      clearFieldError("customTitle");
                    }}
                    placeholder="Ex.: Internet Fibra, Academia..."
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
                          selected={customCategoryId === category.id}
                          onPress={() => {
                            void triggerSelectionHaptic();
                            setCustomCategoryId(category.id);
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
                </>
              ) : null}

              <CurrencyInput
                label="Valor mensal"
                size="hero"
                amountCents={fixedAmountCents}
                onChangeAmountCents={(cents) => {
                  setFixedAmountCents(cents);
                  clearFieldError("amountCents");
                }}
                enableCalculator
                helperText="Você pode ajustar o valor sugerido se pagar diferente"
                error={fieldErrors.amountCents}
              />

              <DateInput
                label="Começa em"
                value={startDate}
                onChange={(iso) => {
                  setStartDate(iso);
                  clearFieldError("startDate");
                }}
                error={fieldErrors.startDate}
              />
            </Card>
          )}
        </ScrollView>

        <View
          className="border-t px-4 py-3"
          style={{
            backgroundColor: theme.background,
            borderColor: theme.border,
          }}
        >
          <Button
            label={
              expenseType === EXPENSE_TYPE.VARIABLE
                ? "Salvar gasto"
                : "Salvar assinatura"
            }
            loading={isSubmitting}
            onPress={() => void handleSubmit()}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
