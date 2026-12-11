import {
  ArrowDown2,
  ArrowUp2,
  CloseCircle,
  SearchNormal1,
  Setting4,
} from "iconsax-react-nativejs";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

import { Chip } from "@/components/ui/Chip";
import { Input } from "@/components/ui/Input";
import { EXPENSE_TYPE } from "@/domain/constants/expense";
import type { Category } from "@/domain/entities";
import type { ExpensePeriodFilter, ExpenseSortBy } from "@/domain/types";
import type { ExpenseTypeFilter } from "@/hooks/useExpenseFilters";
import { usePreferences } from "@/providers/PreferencesProvider";
import {
  getCategoryColor,
  LIGHT_CARD_SHADOW,
  RADII,
  TABULAR_NUMS_STYLE,
} from "@/theme/tokens";
import { triggerSelectionHaptic } from "@/utils/haptics";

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
  { value: EXPENSE_TYPE.VARIABLE, label: "Dia a dia" },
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
  const { theme, isDark } = usePreferences();
  const [isExpanded, setIsExpanded] = useState(false);

  const activeSecondaryCount =
    (type !== "ALL" ? 1 : 0) +
    (period !== "FULL_MONTH" ? 1 : 0) +
    (categoryId !== null ? 1 : 0) +
    (sortBy !== "DATE_DESC" ? 1 : 0);

  const isHighlighted = isExpanded || activeSecondaryCount > 0;

  return (
    <View className="gap-y-3">
      <View className="flex-row items-center gap-x-2">
        <Input
          value={search}
          onChangeText={onSearchChange}
          placeholder="Buscar gasto..."
          accessibilityLabel="Buscar gastos por título ou observação"
          returnKeyType="search"
          containerClassName="flex-1"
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
                onPress={() => {
                  void triggerSelectionHaptic();
                  onSearchChange("");
                }}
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

        <Pressable
          onPress={() => {
            void triggerSelectionHaptic();
            setIsExpanded((prev) => !prev);
          }}
          accessibilityRole="button"
          accessibilityLabel={
            activeSecondaryCount > 0
              ? `Filtros, ${activeSecondaryCount} ativos`
              : "Abrir filtros"
          }
          accessibilityState={{ expanded: isExpanded }}
          className="min-h-12 flex-row items-center justify-center gap-x-1.5 border px-3.5"
          style={({ pressed }) => [
            {
              backgroundColor: isHighlighted
                ? theme.primarySoft
                : theme.surface,
              borderColor: isHighlighted ? theme.primary : theme.border,
              borderRadius: RADII.control,
            },
            !isDark && !isHighlighted && LIGHT_CARD_SHADOW,
            pressed && { opacity: 0.84, transform: [{ scale: 0.98 }] },
          ]}
        >
          <Setting4
            size={18}
            color={isHighlighted ? theme.primary : theme.foreground}
            variant={isHighlighted ? "Bold" : "Linear"}
          />
          <Text
            className="text-sm font-semibold"
            style={[
              {
                color: isHighlighted ? theme.primary : theme.foreground,
              },
              TABULAR_NUMS_STYLE,
            ]}
          >
            {activeSecondaryCount > 0
              ? `Filtros · ${activeSecondaryCount}`
              : "Filtros"}
          </Text>
          {isExpanded ? (
            <ArrowUp2
              size={14}
              color={isHighlighted ? theme.primary : theme.mutedForeground}
              variant="Linear"
            />
          ) : (
            <ArrowDown2
              size={14}
              color={isHighlighted ? theme.primary : theme.mutedForeground}
              variant="Linear"
            />
          )}
        </Pressable>
      </View>

      {!isExpanded && activeSecondaryCount > 0 ? (
        <View className="flex-row items-center justify-between px-0.5">
          <Text
            className="text-xs font-medium"
            style={[{ color: theme.mutedForeground }, TABULAR_NUMS_STYLE]}
          >
            {activeSecondaryCount}{" "}
            {activeSecondaryCount === 1
              ? "filtro aplicado"
              : "filtros aplicados"}
          </Text>
          <Pressable
            onPress={() => {
              void triggerSelectionHaptic();
              onResetFilters();
            }}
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
        </View>
      ) : null}

      {isExpanded ? (
        <View
          className="gap-y-3.5 border p-4"
          style={[
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              borderRadius: RADII.card,
            },
            !isDark && LIGHT_CARD_SHADOW,
          ]}
        >
          <View className="flex-row items-center justify-between">
            <Text
              className="text-sm font-semibold"
              style={{ color: theme.foreground }}
            >
              Refinar lista
            </Text>

            {hasActiveFilters ? (
              <Pressable
                onPress={() => {
                  void triggerSelectionHaptic();
                  onResetFilters();
                }}
                accessibilityRole="button"
                accessibilityLabel="Limpar todos os filtros"
                className="min-h-11 items-center justify-center rounded-full px-3 active:opacity-75"
              >
                <Text
                  className="text-xs font-semibold"
                  style={{ color: theme.primary }}
                >
                  Limpar tudo
                </Text>
              </Pressable>
            ) : null}
          </View>

          <View className="gap-y-1.5">
            <Text
              className="text-xs font-medium"
              style={{ color: theme.mutedForeground }}
            >
              Tipo de gasto
            </Text>
            <View className="flex-row gap-x-2">
              {TYPE_OPTIONS.map((option) => (
                <Chip
                  key={option.value}
                  label={option.label}
                  selected={type === option.value}
                  onPress={() => {
                    void triggerSelectionHaptic();
                    onTypeChange(option.value);
                  }}
                  className="flex-1"
                />
              ))}
            </View>
          </View>

          {isCurrentMonth ? (
            <View className="gap-y-1.5">
              <Text
                className="text-xs font-medium"
                style={{ color: theme.mutedForeground }}
              >
                Período
              </Text>
              <View className="flex-row gap-x-2">
                {PERIOD_OPTIONS.map((option) => (
                  <Chip
                    key={option.value}
                    label={option.label}
                    selected={period === option.value}
                    onPress={() => {
                      void triggerSelectionHaptic();
                      onPeriodChange(option.value);
                    }}
                    className="flex-1"
                  />
                ))}
              </View>
            </View>
          ) : null}

          <View className="gap-y-1.5">
            <Text
              className="text-xs font-medium"
              style={{ color: theme.mutedForeground }}
            >
              Ordenar por
            </Text>
            <View className="flex-row gap-x-2">
              {SORT_OPTIONS.map((option) => (
                <Chip
                  key={option.value}
                  label={option.label}
                  selected={sortBy === option.value}
                  onPress={() => {
                    void triggerSelectionHaptic();
                    onSortByChange(option.value);
                  }}
                  className="flex-1"
                />
              ))}
            </View>
          </View>

          {categories.length > 0 ? (
            <View className="gap-y-1.5">
              <Text
                className="text-xs font-medium"
                style={{ color: theme.mutedForeground }}
              >
                Categoria
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8 }}
              >
                <Chip
                  label="Todas"
                  selected={categoryId === null}
                  onPress={() => {
                    void triggerSelectionHaptic();
                    onCategoryChange(null);
                  }}
                />
                {categories.map((category, index) => (
                  <Chip
                    key={category.id}
                    label={category.name}
                    dotColor={getCategoryColor(category.id, index)}
                    selected={categoryId === category.id}
                    onPress={() => {
                      void triggerSelectionHaptic();
                      onCategoryChange(
                        categoryId === category.id ? null : category.id,
                      );
                    }}
                  />
                ))}
              </ScrollView>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
