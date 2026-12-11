import { Copy } from "iconsax-react-nativejs";
import { Pressable, Text, View } from "react-native";

import { EXPENSE_TYPE } from "@/domain/constants/expense";
import type { ExpenseWithCategory } from "@/domain/entities";
import {
  COLORS,
  EXPENSE_TYPE_COLORS,
  EXPENSE_TYPE_LABELS,
  getCategoryColor,
} from "@/theme/tokens";
import { formatCurrency } from "@/utils/currency";
import { formatDisplayDate } from "@/utils/dates";

export interface ExpenseListItemProps {
  expense: ExpenseWithCategory;
  onPress: (expense: ExpenseWithCategory) => void;
  onDuplicate?: (expense: ExpenseWithCategory) => void;
}

export function ExpenseListItem({
  expense,
  onPress,
  onDuplicate,
}: ExpenseListItemProps) {
  const categoryColor = getCategoryColor(expense.categoryId);
  const typeColor = EXPENSE_TYPE_COLORS[expense.type];
  const typeLabel = EXPENSE_TYPE_LABELS[expense.type];
  const formattedAmount = formatCurrency(expense.amountCents);
  const formattedDate = formatDisplayDate(expense.expenseDate);
  const canDuplicate =
    expense.type === EXPENSE_TYPE.VARIABLE && Boolean(onDuplicate);

  return (
    <View className="flex-row items-center rounded-2xl border border-foreground/10 bg-card">
      <Pressable
        onPress={() => onPress(expense)}
        accessibilityRole="button"
        accessibilityLabel={`${expense.title}, ${expense.categoryName}, ${typeLabel}, ${formattedAmount}, em ${formattedDate}`}
        className="min-h-16 flex-1 flex-row items-center justify-between gap-x-3 px-4 py-3.5 active:opacity-80"
      >
        <View className="flex-1 flex-row items-center gap-x-3">
          <View
            className="h-10 w-1.5 rounded-full"
            style={{ backgroundColor: categoryColor }}
          />

          <View className="flex-1 gap-y-1">
            <Text
              numberOfLines={1}
              className="text-base font-semibold text-foreground"
            >
              {expense.title}
            </Text>

            <View className="flex-row flex-wrap items-center gap-x-2 gap-y-1">
              <Text className="text-xs text-foreground/70">
                {expense.categoryName}
              </Text>

              <View
                className="rounded-full px-2 py-0.5"
                style={{ backgroundColor: `${typeColor}26` }}
              >
                <Text
                  className="text-[11px] font-semibold"
                  style={{ color: typeColor }}
                >
                  {typeLabel}
                </Text>
              </View>
            </View>
          </View>
        </View>

        <View className="items-end gap-y-1">
          <Text className="text-base font-bold text-foreground">
            {formattedAmount}
          </Text>
          <Text className="text-xs text-foreground/60">{formattedDate}</Text>
        </View>
      </Pressable>

      {canDuplicate && onDuplicate ? (
        <Pressable
          onPress={() => onDuplicate(expense)}
          accessibilityRole="button"
          accessibilityLabel="Duplicar gasto"
          className="mr-2 h-11 w-11 items-center justify-center rounded-xl border border-foreground/10 bg-background/50 active:opacity-75"
        >
          <Copy size={18} color={COLORS.mutedForeground} variant="Linear" />
        </Pressable>
      ) : null}
    </View>
  );
}
