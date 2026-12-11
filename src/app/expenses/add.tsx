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
import type { IsoDateString, YearMonth } from "@/domain/types";
import { useCatalog, useCreateExpense } from "@/hooks";
import { getCategoryColor } from "@/theme/tokens";
import { formatCurrency } from "@/utils/currency";
import { getCurrentYearMonth, getTodayIsoDate } from "@/utils/dates";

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
    () => (isDuplicated ? getTodayIsoDate() : resolveInitialDate(params.yearMonth)),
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
    setExpenseType(nextType);
    resetErrors();
  };

  const handleSelectService = async (service: Service) => {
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
      });
      if (ok) {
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
      router.back();
    }
  };

  if (isLoadingCatalog) {
    return (
      <SafeAreaView className="flex-1 bg-background" edges={["bottom"]}>
        <LoadingState message="Carregando categorias e catálogo..." />
      </SafeAreaView>
    );
  }

  if (catalogError) {
    return (
      <SafeAreaView className="flex-1 bg-background p-4" edges={["bottom"]}>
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
    <SafeAreaView className="flex-1 bg-background" edges={["bottom"]}>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ padding: 16, gap: 20, paddingBottom: 40 }}
          keyboardShouldPersistTaps="handled"
        >
          <View className="gap-y-2">
            <Text className="text-sm font-medium text-foreground/75">
              Tipo de gasto
            </Text>
            <View className="flex-row gap-x-3">
              <Chip
                label="Variável"
                selected={expenseType === EXPENSE_TYPE.VARIABLE}
                onPress={() => handleSelectMode(EXPENSE_TYPE.VARIABLE)}
                className="flex-1"
              />
              <Chip
                label="Fixo"
                selected={expenseType === EXPENSE_TYPE.FIXED}
                onPress={() => handleSelectMode(EXPENSE_TYPE.FIXED)}
                className="flex-1"
              />
            </View>
          </View>

          {isDuplicated ? (
            <Card className="border-primary/40 bg-primary/10 py-3.5">
              <Text className="text-sm leading-5 text-foreground">
                Gasto duplicado com data de hoje. Revise o título, valor ou
                categoria e toque em salvar para confirmar.
              </Text>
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

          {expenseType === EXPENSE_TYPE.VARIABLE ? (
            <Card className="gap-y-5">
              <Input
                label="Título"
                value={title}
                onChangeText={(val) => {
                  setTitle(val);
                  clearFieldError("title");
                }}
                placeholder="Ex.: Supermercado da semana"
                error={fieldErrors.title}
                returnKeyType="next"
              />

              <CurrencyInput
                label="Valor"
                amountCents={variableAmountCents}
                onChangeAmountCents={(cents) => {
                  setVariableAmountCents(cents);
                  clearFieldError("amountCents");
                }}
                error={fieldErrors.amountCents}
              />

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
                      selected={variableCategoryId === category.id}
                      onPress={() => {
                        setVariableCategoryId(category.id);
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

              <DateInput
                label="Data do gasto"
                value={expenseDate}
                onChange={(iso) => {
                  setExpenseDate(iso);
                  clearFieldError("expenseDate");
                }}
                error={fieldErrors.expenseDate}
              />
            </Card>
          ) : (
            <Card className="gap-y-5">
              <View className="gap-y-2">
                <Text className="text-sm font-medium text-foreground">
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
                    className="text-xs font-medium text-error"
                  >
                    {fieldErrors.serviceId}
                  </Text>
                ) : null}
              </View>

              {selectedService && !selectedService.isCustom ? (
                <>
                  <View className="gap-y-2">
                    <Text className="text-sm font-medium text-foreground">
                      Plano
                    </Text>
                    {isLoadingPlans ? (
                      <LoadingState message="Carregando planos..." />
                    ) : plansError ? (
                      <Text className="text-xs font-medium text-error">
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
                        className="text-xs font-medium text-error"
                      >
                        {fieldErrors.planId}
                      </Text>
                    ) : null}
                  </View>

                  <View className="gap-y-1.5">
                    <Text className="text-sm font-medium text-foreground">
                      Categoria
                    </Text>
                    <View className="min-h-12 justify-center rounded-2xl border border-foreground/10 bg-background/60 px-3.5">
                      <Text className="text-sm font-medium text-foreground/80">
                        {selectedServiceCategoryName} (automática do catálogo)
                      </Text>
                    </View>
                  </View>
                </>
              ) : null}

              {selectedService?.isCustom ? (
                <>
                  <Input
                    label="Título do serviço personalizado"
                    value={customTitle}
                    onChangeText={(val) => {
                      setCustomTitle(val);
                      clearFieldError("customTitle");
                    }}
                    placeholder="Ex.: Internet Fibra, Academia..."
                    error={fieldErrors.customTitle}
                  />

                  <View className="gap-y-2">
                    <Text className="text-sm font-medium text-foreground">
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
                            setCustomCategoryId(category.id);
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
                </>
              ) : null}

              <CurrencyInput
                label="Valor mensal"
                amountCents={fixedAmountCents}
                onChangeAmountCents={(cents) => {
                  setFixedAmountCents(cents);
                  clearFieldError("amountCents");
                }}
                helperText="Valor sugerido pelo plano pode ser ajustado manualmente"
                error={fieldErrors.amountCents}
              />

              <DateInput
                label="Data de início"
                value={startDate}
                onChange={(iso) => {
                  setStartDate(iso);
                  clearFieldError("startDate");
                }}
                error={fieldErrors.startDate}
              />
            </Card>
          )}

          <Button
            label={
              expenseType === EXPENSE_TYPE.VARIABLE
                ? "Salvar gasto variável"
                : "Salvar gasto fixo"
            }
            loading={isSubmitting}
            onPress={() => void handleSubmit()}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
