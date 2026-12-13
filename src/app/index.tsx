import { useRouter, type Href } from "expo-router";
import {
  Add,
  Eye,
  EyeSlash,
  Receipt21,
  Repeat,
  Setting2,
} from "iconsax-react-nativejs";
import { useCallback, useMemo } from "react";
import {
  Pressable,
  RefreshControl,
  SectionList,
  Text,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import { CategoryBreakdownChart } from "@/components/charts/CategoryBreakdownChart";
import { ExpenseTypeChart } from "@/components/charts/ExpenseTypeChart";
import { MonthlySummaryCard } from "@/components/dashboard/MonthlySummaryCard";
import { MonthSelector } from "@/components/dashboard/MonthSelector";
import { ExpenseFiltersBar } from "@/components/expenses/ExpenseFiltersBar";
import { ExpenseListItem } from "@/components/expenses/ExpenseListItem";
import {
  Button,
  EmptyState,
  ErrorState,
  LoadingState,
} from "@/components/ui";
import type { ExpenseWithCategory } from "@/domain/entities";
import {
  useCategories,
  useExpenseFilters,
  useExpenses,
  useMonth,
} from "@/hooks";
import { usePreferences } from "@/providers/PreferencesProvider";
import { LIGHT_CARD_SHADOW, RADII, TABULAR_NUMS_STYLE } from "@/theme/tokens";
import { formatCurrency } from "@/utils/currency";
import {
  getTodayIsoDate,
  groupExpensesByDate,
  type ExpenseDateSection,
} from "@/utils/dates";
import { triggerLightImpact, triggerSelectionHaptic } from "@/utils/haptics";

export default function DashboardScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme, isDark, isPrivacyMode, togglePrivacyMode, maskCurrency } =
    usePreferences();

  const {
    yearMonth,
    monthLabel,
    isCurrentMonth,
    goToPreviousMonth,
    goToNextMonth,
    goToCurrentMonth,
  } = useMonth();

  const {
    search,
    type,
    categoryId,
    period,
    sortBy,
    filters,
    hasActiveFilters,
    setSearch,
    setType,
    setCategoryId,
    setPeriod,
    setSortBy,
    resetPeriod,
    resetFilters,
  } = useExpenseFilters();

  const { categories } = useCategories();
  const { expenses, summary, isLoading, error, refresh } = useExpenses(
    yearMonth,
    filters,
  );

  const handlePreviousMonth = useCallback(() => {
    resetPeriod();
    goToPreviousMonth();
  }, [goToPreviousMonth, resetPeriod]);

  const handleNextMonth = useCallback(() => {
    resetPeriod();
    goToNextMonth();
  }, [goToNextMonth, resetPeriod]);

  const handleCurrentMonth = useCallback(() => {
    resetPeriod();
    goToCurrentMonth();
  }, [goToCurrentMonth, resetPeriod]);

  const handleOpenAddExpense = useCallback(() => {
    router.push(`/expenses/add?yearMonth=${yearMonth}` as Href);
  }, [router, yearMonth]);

  const handleOpenFixedExpenses = useCallback(() => {
    router.push("/fixed-expenses" as Href);
  }, [router]);

  const handleOpenSettings = useCallback(() => {
    router.push(`/settings?yearMonth=${yearMonth}` as Href);
  }, [router, yearMonth]);

  const handleOpenExpenseDetail = useCallback(
    (expense: ExpenseWithCategory) => {
      router.push(`/expenses/${expense.id}` as Href);
    },
    [router],
  );

  const handleDuplicateExpense = useCallback(
    (expense: ExpenseWithCategory) => {
      router.push({
        pathname: "/expenses/add",
        params: {
          mode: "variable",
          title: expense.title,
          amountCents: String(expense.amountCents),
          categoryId: expense.categoryId,
          duplicated: "1",
        },
      } as unknown as Href);
    },
    [router],
  );

  const todayIsoDate = getTodayIsoDate();

  const sections = useMemo<ExpenseDateSection[]>(() => {
    if (expenses.length === 0) {
      return [];
    }

    if (sortBy === "AMOUNT_DESC") {
      const subtotalCents = expenses.reduce(
        (acc, item) => acc + item.amountCents,
        0,
      );
      return [
        {
          date: "AMOUNT_DESC",
          title: "Maior valor",
          subtotalCents,
          data: expenses,
        },
      ];
    }

    return groupExpensesByDate(expenses, todayIsoDate);
  }, [expenses, sortBy, todayIsoDate]);

  const monthHasAnyExpenses = (summary?.totalCents ?? 0) > 0;

  const listHeader = useMemo(
    () => (
      <View className="gap-y-5 pb-3">
        <View className="flex-row items-center justify-between gap-x-2 pt-2">
          <Text
            accessibilityRole="header"
            className="flex-1 text-2xl font-bold tracking-tight"
            style={{ color: theme.foreground }}
          >
            BudgetWise
          </Text>

          <View className="flex-row items-center gap-x-2">
            <Pressable
              onPress={() => {
                void triggerSelectionHaptic();
                void togglePrivacyMode();
              }}
              accessibilityRole="button"
              accessibilityLabel={
                isPrivacyMode
                  ? "Mostrar valores na tela"
                  : "Esconder valores na tela"
              }
              className="h-12 w-12 items-center justify-center border"
              style={({ pressed }) => [
                {
                  backgroundColor: isPrivacyMode
                    ? theme.primarySoft
                    : theme.surface,
                  borderColor: isPrivacyMode ? theme.primary : theme.border,
                  borderRadius: RADII.control,
                },
                !isDark && !isPrivacyMode && LIGHT_CARD_SHADOW,
                pressed && { opacity: 0.82, transform: [{ scale: 0.96 }] },
              ]}
            >
              {isPrivacyMode ? (
                <EyeSlash size={18} color={theme.primary} variant="Bold" />
              ) : (
                <Eye size={18} color={theme.foreground} variant="Linear" />
              )}
            </Pressable>

            <Pressable
              onPress={() => {
                void triggerSelectionHaptic();
                handleOpenFixedExpenses();
              }}
              accessibilityRole="button"
              accessibilityLabel="Assinaturas e gastos fixos"
              className="min-h-12 flex-row items-center gap-x-1.5 border px-3.5 py-2"
              style={({ pressed }) => [
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                  borderRadius: RADII.control,
                },
                !isDark && LIGHT_CARD_SHADOW,
                pressed && { opacity: 0.82, transform: [{ scale: 0.96 }] },
              ]}
            >
              <Repeat size={17} color={theme.primary} variant="Linear" />
              <Text
                className="text-sm font-semibold"
                style={{ color: theme.foreground }}
              >
                Fixos
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                void triggerSelectionHaptic();
                handleOpenSettings();
              }}
              accessibilityRole="button"
              accessibilityLabel="Preferências e cópia de segurança"
              className="h-12 w-12 items-center justify-center border"
              style={({ pressed }) => [
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                  borderRadius: RADII.control,
                },
                !isDark && LIGHT_CARD_SHADOW,
                pressed && { opacity: 0.82, transform: [{ scale: 0.96 }] },
              ]}
            >
              <Setting2 size={18} color={theme.foreground} variant="Linear" />
            </Pressable>
          </View>
        </View>

        <MonthSelector
          monthLabel={monthLabel}
          isCurrentMonth={isCurrentMonth}
          onPrevious={handlePreviousMonth}
          onNext={handleNextMonth}
          onGoToCurrent={handleCurrentMonth}
        />

        {summary ? (
          <>
            <MonthlySummaryCard summary={summary} />

            <ExpenseTypeChart
              items={summary.byType}
              totalCents={summary.totalCents}
            />

            <CategoryBreakdownChart
              items={summary.byCategory}
              totalCents={summary.totalCents}
            />
          </>
        ) : null}

        <ExpenseFiltersBar
          search={search}
          type={type}
          categoryId={categoryId}
          period={period}
          sortBy={sortBy}
          isCurrentMonth={isCurrentMonth}
          categories={categories}
          hasActiveFilters={hasActiveFilters}
          onSearchChange={setSearch}
          onTypeChange={setType}
          onCategoryChange={setCategoryId}
          onPeriodChange={setPeriod}
          onSortByChange={setSortBy}
          onResetFilters={resetFilters}
        />

        <View className="flex-row items-center justify-between pt-1">
          <Text
            className="text-base font-semibold"
            style={{ color: theme.foreground }}
          >
            Gastos do mês
          </Text>
          <Text
            className="text-xs font-medium"
            style={[{ color: theme.mutedForeground }, TABULAR_NUMS_STYLE]}
          >
            {expenses.length} {expenses.length === 1 ? "item" : "itens"}
          </Text>
        </View>
      </View>
    ),
    [
      theme,
      isDark,
      isPrivacyMode,
      togglePrivacyMode,
      handleOpenFixedExpenses,
      handleOpenSettings,
      monthLabel,
      isCurrentMonth,
      handlePreviousMonth,
      handleNextMonth,
      handleCurrentMonth,
      summary,
      search,
      type,
      categoryId,
      period,
      sortBy,
      categories,
      hasActiveFilters,
      setSearch,
      setType,
      setCategoryId,
      setPeriod,
      setSortBy,
      resetFilters,
      expenses.length,
    ],
  );

  const listEmpty = useMemo(() => {
    if (error) {
      return (
        <ErrorState
          title="Não foi possível carregar os gastos"
          message={error.message}
          onRetry={() => void refresh()}
        />
      );
    }

    if (isLoading && !summary) {
      return <LoadingState message="Carregando gastos do mês..." />;
    }

    if (monthHasAnyExpenses && hasActiveFilters) {
      return (
        <EmptyState
          title="Nenhum gasto encontrado"
          description="Não encontramos gastos com esses filtros neste mês."
          icon={
            <Receipt21
              size={28}
              color={theme.primary}
              variant="Bulk"
            />
          }
          actionLabel="Limpar filtros"
          onAction={resetFilters}
        />
      );
    }

    return (
      <EmptyState
        title="Nenhum gasto neste mês"
        description="Toque em Novo gasto para anotar algo do dia a dia ou cadastrar uma assinatura."
        icon={<Receipt21 size={28} color={theme.primary} variant="Bulk" />}
        actionLabel="Novo gasto"
        onAction={handleOpenAddExpense}
      />
    );
  }, [
    error,
    isLoading,
    summary,
    monthHasAnyExpenses,
    hasActiveFilters,
    refresh,
    resetFilters,
    handleOpenAddExpense,
    theme,
  ]);

  const renderExpenseItem = useCallback(
    ({ item }: { item: ExpenseWithCategory }) => (
      <ExpenseListItem
        expense={item}
        onPress={handleOpenExpenseDetail}
        onDuplicate={handleDuplicateExpense}
      />
    ),
    [handleOpenExpenseDetail, handleDuplicateExpense],
  );

  const renderSectionHeader = useCallback(
    ({ section }: { section: ExpenseDateSection }) => (
      <View
        className="flex-row items-center justify-between pb-2 pt-4"
        style={{ backgroundColor: theme.background }}
      >
        <Text
          className="text-sm font-semibold"
          style={{ color: theme.mutedForeground }}
        >
          {section.title}
        </Text>
        <Text
          className="text-sm font-semibold"
          style={[{ color: theme.foreground }, TABULAR_NUMS_STYLE]}
        >
          {maskCurrency(formatCurrency(section.subtotalCents))}
        </Text>
      </View>
    ),
    [theme, maskCurrency],
  );

  const bottomCtaOffset = Math.max(insets.bottom, 16);

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: theme.background }}
      edges={["top"]}
    >
      <View style={{ flex: 1 }}>
        <SectionList
          style={{ flex: 1 }}
          sections={sections}
          keyExtractor={(item) => item.id}
          renderItem={renderExpenseItem}
          renderSectionHeader={renderSectionHeader}
          ListHeaderComponent={listHeader}
          ListEmptyComponent={listEmpty}
          stickySectionHeadersEnabled={false}
          ItemSeparatorComponent={() => <View className="h-3" />}
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingBottom: 96 + bottomCtaOffset,
            flexGrow: 1,
          }}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={isLoading && Boolean(summary)}
              onRefresh={() => void refresh()}
              tintColor={theme.primary}
              colors={[theme.primary]}
            />
          }
        />

        <View
          style={{
            position: "absolute",
            left: 16,
            right: 16,
            bottom: bottomCtaOffset,
          }}
        >
          <Button
            label="Novo gasto"
            onPress={() => {
              void triggerLightImpact();
              handleOpenAddExpense();
            }}
            accessibilityLabel="Adicionar novo gasto"
          >
            <Add size={20} color={theme.primaryForeground} variant="Linear" />
          </Button>
        </View>
      </View>
    </SafeAreaView>
  );
}
