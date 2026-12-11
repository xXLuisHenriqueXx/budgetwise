import { CloseCircle, SearchNormal1 } from "iconsax-react-nativejs";
import { Pressable, ScrollView, Text, View } from "react-native";

import { Chip } from "@/components/ui/Chip";
import { Input } from "@/components/ui/Input";
import { EXPENSE_TYPE } from "@/domain/constants/expense";
import type { Category } from "@/domain/entities";
import type { ExpenseTypeFilter } from "@/hooks/useExpenseFilters";
import { COLORS, getCategoryColor } from "@/theme/tokens";

export interface ExpenseFiltersBarProps {
  search: string;
  type: ExpenseTypeFilter;
  categoryId: string | null;
  categories: Category[];
  hasActiveFilters: boolean;
  onSearchChange: (value: string) => void;
  onTypeChange: (type: ExpenseTypeFilter) => void;
  onCategoryChange: (categoryId: string | null) => void;
  onResetFilters: () => void;
}

const TYPE_OPTIONS: readonly { value: ExpenseTypeFilter; label: string }[] = [
  { value: "ALL", label: "Todos" },
  { value: EXPENSE_TYPE.FIXED, label: "Fixos" },
  { value: EXPENSE_TYPE.VARIABLE, label: "Variáveis" },
];

export function ExpenseFiltersBar({
  search,
  type,
  categoryId,
  categories,
  hasActiveFilters,
  onSearchChange,
  onTypeChange,
  onCategoryChange,
  onResetFilters,
}: ExpenseFiltersBarProps) {
  return (
    <View className="gap-y-3">
      <View className="flex-row items-center justify-between">
        <Text className="text-base font-semibold text-foreground">
          Filtrar gastos
        </Text>

        {hasActiveFilters ? (
          <Pressable
            onPress={onResetFilters}
            accessibilityRole="button"
            accessibilityLabel="Limpar todos os filtros"
            className="min-h-11 items-center justify-center rounded-full px-3 active:bg-foreground/10"
          >
            <Text className="text-xs font-semibold text-primary">
              Limpar filtros
            </Text>
          </Pressable>
        ) : null}
      </View>

      <Input
        value={search}
        onChangeText={onSearchChange}
        placeholder="Buscar por título..."
        accessibilityLabel="Buscar gastos por título"
        returnKeyType="search"
        leftAdornment={
          <SearchNormal1
            size={18}
            color={COLORS.mutedForeground}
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
                color={COLORS.mutedForeground}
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
