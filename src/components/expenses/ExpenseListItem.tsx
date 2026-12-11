import { Copy, NoteText } from "iconsax-react-nativejs";
import { Pressable, Text, View } from "react-native";

import { EXPENSE_TYPE } from "@/domain/constants/expense";
import type { ExpenseWithCategory } from "@/domain/entities";
import { usePreferences } from "@/providers/PreferencesProvider";
import {
  EXPENSE_TYPE_LABELS,
  getCategoryColor,
  getExpenseTypeColor,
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
  const { theme, maskCurrency } = usePreferences();
  const categoryColor = getCategoryColor(expense.categoryId);
  const typeColor = getExpenseTypeColor(expense.type, theme);
  const typeLabel = EXPENSE_TYPE_LABELS[expense.type];
  const formattedAmount = maskCurrency(formatCurrency(expense.amountCents));
  const formattedDate = formatDisplayDate(expense.expenseDate);
  const canDuplicate =
    expense.type === EXPENSE_TYPE.VARIABLE && Boolean(onDuplicate);

  return (
    <View
      className="flex-row items-center rounded-2xl border"
      style={{
        backgroundColor: theme.surface,
        borderColor: theme.border,
      }}
    >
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
              className="text-base font-semibold"
              style={{ color: theme.foreground }}
            >
              {expense.title}
            </Text>

            <View className="flex-row flex-wrap items-center gap-x-2 gap-y-1">
              <Text
                className="text-xs"
                style={{ color: theme.mutedForeground }}
              >
                {expense.categoryName}
              </Text>

              <View
                className="rounded-full px-2 py-0.5"
                style={{ backgroundColor: `${typeColor}24` }}
              >
                <Text
                  className="text-[11px] font-semibold"
                  style={{ color: typeColor }}
                >
                  {typeLabel}
                </Text>
              </View>
            </View>

            {expense.notes ? (
              <View className="flex-row items-center gap-x-1 pt-0.5">
                <NoteText
                  size={13}
                  color={theme.mutedForeground}
                  variant="Linear"
                />
                <Text
                  numberOfLines={1}
                  className="flex-1 text-xs"
                  style={{ color: theme.mutedForeground }}
                >
                  {expense.notes}
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        <View className="items-end gap-y-1">
          <Text
            className="text-base font-bold"
            style={{ color: theme.foreground }}
          >
            {formattedAmount}
          </Text>
          <Text className="text-xs" style={{ color: theme.mutedForeground }}>
            {formattedDate}
          </Text>
        </View>
      </Pressable>

      {canDuplicate && onDuplicate ? (
        <Pressable
          onPress={() => onDuplicate(expense)}
          accessibilityRole="button"
          accessibilityLabel="Duplicar gasto"
          className="mr-2 h-11 w-11 items-center justify-center rounded-xl border active:opacity-75"
          style={{
            backgroundColor: theme.background,
            borderColor: theme.border,
          }}
        >
          <Copy size={18} color={theme.mutedForeground} variant="Linear" />
        </Pressable>
      ) : null}
    </View>
  );
}
