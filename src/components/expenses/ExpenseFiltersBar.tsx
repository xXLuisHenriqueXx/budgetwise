import { CloseCircle, SearchNormal1 } from "iconsax-react-nativejs";
import { Pressable, ScrollView, Text, View } from "react-native";

import { Chip } from "@/components/ui/Chip";
import { Input } from "@/components/ui/Input";
import { EXPENSE_TYPE } from "@/domain/constants/expense";
import type { Category } from "@/domain/entities";
import type { ExpensePeriodFilter, ExpenseSortBy } from "@/domain/types";
import type { ExpenseTypeFilter } from "@/hooks/useExpenseFilters";
import { usePreferences } from "@/providers/PreferencesProvider";
import { getCategoryColor } from "@/theme/tokens";

export interface ExpenseFiltersBarProps {
  search: string;
  type: ExpenseTypeFilter;
  categoryId: string | null;
  period: ExpensePeriodFilter;
  sortBy: ExpenseSortBy;
  isCurrentMonth: boolean;
  categories: Category[];
  hasActiveFilters: boolean;
  onSearchChange: (value: string) => void;
  onTypeChange: (type: ExpenseTypeFilter) => void;
  onCategoryChange: (categoryId: string | null) => void;
  onPeriodChange: (period: ExpensePeriodFilter) => void;
  onSortByChange: (sortBy: ExpenseSortBy) => void;
  onResetFilters: () => void;
}

const TYPE_OPTIONS: readonly { value: ExpenseTypeFilter; label: string }[] = [
  { value: "ALL", label: "Todos" },
  { value: EXPENSE_TYPE.FIXED, label: "Fixos" },
  { value: EXPENSE_TYPE.VARIABLE, label: "Variáveis" },
];

const PERIOD_OPTIONS: readonly { value: ExpensePeriodFilter; label: string }[] =
  [
    { value: "FULL_MONTH", label: "Mês todo" },
    { value: "LAST_7_DAYS", label: "7 dias" },
    { value: "TODAY", label: "Hoje" },
  ];

const SORT_OPTIONS: readonly { value: ExpenseSortBy; label: string }[] = [
  { value: "DATE_DESC", label: "Mais recentes" },
  { value: "AMOUNT_DESC", label: "Maior valor" },
];

export function ExpenseFiltersBar({
  search,
  type,
  categoryId,
  period,
  sortBy,
  isCurrentMonth,
  categories,
  hasActiveFilters,
  onSearchChange,
  onTypeChange,
  onCategoryChange,
  onPeriodChange,
  onSortByChange,
  onResetFilters,
}: ExpenseFiltersBarProps) {
  const { theme } = usePreferences();

  return (
    <View className="gap-y-3">
      <View className="flex-row items-center justify-between">
        <Text
          className="text-base font-semibold"
          style={{ color: theme.foreground }}
        >
          Filtrar e ordenar
        </Text>

        {hasActiveFilters ? (
          <Pressable
            onPress={onResetFilters}
            accessibilityRole="button"
            accessibilityLabel="Limpar todos os filtros"
            className="min-h-11 items-center justify-center rounded-full px-3 active:opacity-75"
          >
            <Text
              className="text-xs font-semibold"
              style={{ color: theme.primary }}
            >
              Limpar filtros
            </Text>
          </Pressable>
        ) : null}
      </View>

      <Input
        value={search}
        onChangeText={onSearchChange}
        placeholder="Buscar por título ou observação..."
        accessibilityLabel="Buscar gastos por título ou observação"
        returnKeyType="search"
        leftAdornment={
          <SearchNormal1
            size={18}
            color={theme.mutedForeground}
            variant="Linear"
          />
        }
        rightAdornment={
          search.length > 0 ? (
            <Pressable
              onPress={() => onSearchChange("")}
              accessibilityRole="button"
              accessibilityLabel="Limpar busca"
              className="h-11 w-11 items-center justify-center"
            >
              <CloseCircle
                size={18}
                color={theme.mutedForeground}
                variant="Bold"
              />
            </Pressable>
          ) : null
        }
      />

      <View className="flex-row gap-x-2">
        {TYPE_OPTIONS.map((option) => (
          <Chip
            key={option.value}
            label={option.label}
            selected={type === option.value}
            onPress={() => onTypeChange(option.value)}
            className="flex-1"
          />
        ))}
      </View>

      {isCurrentMonth ? (
        <View className="flex-row gap-x-2">
          {PERIOD_OPTIONS.map((option) => (
            <Chip
              key={option.value}
              label={option.label}
              selected={period === option.value}
              onPress={() => onPeriodChange(option.value)}
              className="flex-1"
            />
          ))}
        </View>
      ) : null}

      <View className="flex-row gap-x-2">
        {SORT_OPTIONS.map((option) => (
          <Chip
            key={option.value}
            label={option.label}
            selected={sortBy === option.value}
            onPress={() => onSortByChange(option.value)}
            className="flex-1"
          />
        ))}
      </View>

      {categories.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
        >
          <Chip
            label="Todas categorias"
            selected={categoryId === null}
            onPress={() => onCategoryChange(null)}
          />
          {categories.map((category, index) => (
            <Chip
              key={category.id}
              label={category.name}
              dotColor={getCategoryColor(category.id, index)}
              selected={categoryId === category.id}
              onPress={() =>
                onCategoryChange(
                  categoryId === category.id ? null : category.id,
                )
              }
            />
          ))}
        </ScrollView>
      ) : null}
    </View>
  );
}
