import { useRouter, type Href } from "expo-router";
import { Add, DocumentDownload, Receipt21, Repeat } from "iconsax-react-nativejs";
import { useCallback, useMemo } from "react";
import { FlatList, Pressable, RefreshControl, Text, View } from "react-native";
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
import { COLORS } from "@/theme/tokens";

export default function DashboardScreen() {
  const router = useRouter();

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
    filters,
    hasActiveFilters,
    setSearch,
    setType,
    setCategoryId,
    resetFilters,
  } = useExpenseFilters();

  const { categories } = useCategories();
  const { expenses, summary, isLoading, error, refresh } = useExpenses(
    yearMonth,
    filters,
  );

  const handleOpenAddExpense = useCallback(() => {
    router.push(`/expenses/add?yearMonth=${yearMonth}` as Href);
  }, [router, yearMonth]);

  const handleOpenFixedExpenses = useCallback(() => {
    router.push("/fixed-expenses" as Href);
  }, [router]);

  const handleOpenBackup = useCallback(() => {
    router.push(`/backup?yearMonth=${yearMonth}` as Href);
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

  const monthHasAnyExpenses = (summary?.totalCents ?? 0) > 0;

  const listHeader = useMemo(
    () => (
      <View className="gap-y-5 pb-4">
        <View className="flex-row items-center justify-between gap-x-3 pt-2">
          <View className="flex-1 gap-y-0.5">
            <Text className="text-2xl font-bold text-foreground">
              BudgetWise
            </Text>
            <Text className="text-xs text-foreground/65">
              Organização financeira mensal offline
            </Text>
          </View>

          <View className="flex-row items-center gap-x-2">
            <Pressable
              onPress={handleOpenBackup}
              accessibilityRole="button"
              accessibilityLabel="Abrir backup e exportação"
              className="h-11 w-11 items-center justify-center rounded-2xl border border-foreground/15 bg-card active:opacity-80"
            >
              <DocumentDownload
                size={18}
                color={COLORS.foreground}
                variant="Linear"
              />
            </Pressable>

            <Pressable
              onPress={handleOpenFixedExpenses}
              accessibilityRole="button"
              accessibilityLabel="Gerenciar gastos fixos"
              className="min-h-11 flex-row items-center gap-x-2 rounded-2xl border border-foreground/15 bg-card px-3.5 py-2 active:opacity-80"
            >
              <Repeat size={18} color={COLORS.primary} variant="Linear" />
              <Text className="text-sm font-semibold text-foreground">
                Fixos
              </Text>
            </Pressable>
          </View>
        </View>

        <MonthSelector
          monthLabel={monthLabel}
          isCurrentMonth={isCurrentMonth}
          onPrevious={goToPreviousMonth}
          onNext={goToNextMonth}
          onGoToCurrent={goToCurrentMonth}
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
          categories={categories}
          hasActiveFilters={hasActiveFilters}
          onSearchChange={setSearch}
          onTypeChange={setType}
          onCategoryChange={setCategoryId}
          onResetFilters={resetFilters}
        />

        <View className="flex-row items-center justify-between pt-1">
          <Text className="text-base font-semibold text-foreground">
            Gastos do mês
          </Text>
          <Text className="text-xs font-medium text-foreground/65">
            {expenses.length}{" "}
            {expenses.length === 1 ? "registro" : "registros"}
          </Text>
        </View>
      </View>
    ),
    [
      handleOpenBackup,
      handleOpenFixedExpenses,
      monthLabel,
      isCurrentMonth,
      goToPreviousMonth,
      goToNextMonth,
      goToCurrentMonth,
      summary,
      search,
      type,
      categoryId,
      categories,
      hasActiveFilters,
      setSearch,
      setType,
      setCategoryId,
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
            <Receipt21 size={36} color={COLORS.mutedForeground} variant="Bulk" />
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
        icon={<Receipt21 size={36} color={COLORS.primary} variant="Bulk" />}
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

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["top", "bottom"]}>
      <View className="flex-1">
        <FlatList
          data={expenses}
          keyExtractor={(item) => item.id}
          renderItem={renderExpenseItem}
          ListHeaderComponent={listHeader}
          ListEmptyComponent={listEmpty}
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
              tintColor={COLORS.primary}
              colors={[COLORS.primary]}
            />
          }
        />

        <View className="absolute bottom-4 left-4 right-4">
          <Button
            label="Adicionar gasto"
            onPress={handleOpenAddExpense}
            accessibilityLabel="Adicionar novo gasto"
            className="shadow-lg"
          >
            <Add size={20} color={COLORS.foreground} variant="Linear" />
          </Button>
        </View>
      </View>
    </SafeAreaView>
  );
}
