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
import { SafeAreaView } from "react-native-safe-area-context";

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
import { formatCurrency } from "@/utils/currency";
import {
  getTodayIsoDate,
  groupExpensesByDate,
  type ExpenseDateSection,
} from "@/utils/dates";

export default function DashboardScreen() {
  const router = useRouter();
  const { theme, isPrivacyMode, togglePrivacyMode, maskCurrency } =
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
          <View className="flex-1 gap-y-0.5">
            <Text
              className="text-2xl font-bold"
              style={{ color: theme.foreground }}
            >
              BudgetWise
            </Text>
            <Text
              className="text-xs"
              style={{ color: theme.mutedForeground }}
            >
              Organização financeira mensal offline
            </Text>
          </View>

          <View className="flex-row items-center gap-x-2">
            <Pressable
              onPress={() => void togglePrivacyMode()}
              accessibilityRole="button"
              accessibilityLabel={
                isPrivacyMode
                  ? "Desativar modo privacidade"
                  : "Ativar modo privacidade"
              }
              className="h-11 w-11 items-center justify-center rounded-2xl border active:opacity-80"
              style={{
                backgroundColor: isPrivacyMode
                  ? theme.primarySoft
                  : theme.surface,
                borderColor: isPrivacyMode ? theme.primary : theme.border,
              }}
            >
              {isPrivacyMode ? (
                <EyeSlash size={18} color={theme.primary} variant="Bold" />
              ) : (
                <Eye size={18} color={theme.foreground} variant="Linear" />
              )}
            </Pressable>

            <Pressable
              onPress={handleOpenFixedExpenses}
              accessibilityRole="button"
              accessibilityLabel="Gerenciar gastos fixos"
              className="min-h-11 flex-row items-center gap-x-1.5 rounded-2xl border px-3 py-2 active:opacity-80"
              style={{
                backgroundColor: theme.surface,
                borderColor: theme.border,
              }}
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
              onPress={handleOpenSettings}
              accessibilityRole="button"
              accessibilityLabel="Preferências e backup"
              className="h-11 w-11 items-center justify-center rounded-2xl border active:opacity-80"
              style={{
                backgroundColor: theme.surface,
                borderColor: theme.border,
              }}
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
            style={{ color: theme.mutedForeground }}
          >
            {expenses.length}{" "}
            {expenses.length === 1 ? "registro" : "registros"}
          </Text>
        </View>
      </View>
    ),
    [
      theme,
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
          description="Nenhum registro deste mês corresponde aos filtros aplicados."
          icon={
            <Receipt21
              size={36}
              color={theme.mutedForeground}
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
        description="Registre seu primeiro gasto variável ou assinatura fixa para acompanhar seus totais e gráficos."
        icon={<Receipt21 size={36} color={theme.primary} variant="Bulk" />}
        actionLabel="Adicionar gasto"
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
        className="flex-row items-center justify-between pb-2 pt-3"
        style={{ backgroundColor: theme.background }}
      >
        <Text
          className="text-xs font-bold uppercase tracking-wide"
          style={{ color: theme.mutedForeground }}
        >
          {section.title}
        </Text>
        <Text
          className="text-xs font-semibold"
          style={{ color: theme.foreground }}
        >
          {maskCurrency(formatCurrency(section.subtotalCents))}
        </Text>
      </View>
    ),
    [theme, maskCurrency],
  );

  return (
    <SafeAreaView
      className="flex-1"
      style={{ backgroundColor: theme.background }}
      edges={["top", "bottom"]}
    >
      <View className="flex-1">
        <SectionList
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
            paddingBottom: 104,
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

        <View className="absolute bottom-4 left-4 right-4">
          <Button
            label="Adicionar gasto"
            onPress={handleOpenAddExpense}
            accessibilityLabel="Adicionar novo gasto"
          >
            <Add size={20} color={theme.primaryForeground} variant="Linear" />
          </Button>
        </View>
      </View>
    </SafeAreaView>
  );
}
