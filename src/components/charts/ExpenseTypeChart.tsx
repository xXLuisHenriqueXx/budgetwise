import { Clock, LockCircle } from "iconsax-react-nativejs";
import { Text, View } from "react-native";
import Svg, { Rect } from "react-native-svg";

import { Card } from "@/components/ui/Card";
import { EXPENSE_TYPE } from "@/domain/constants/expense";
import type { TypeSummaryItem } from "@/domain/types";
import { COLORS, EXPENSE_TYPE_COLORS } from "@/theme/tokens";
import { formatCurrency } from "@/utils/currency";

export interface ExpenseTypeChartProps {
  items: TypeSummaryItem[];
  totalCents: number;
}

const BAR_HEIGHT = 12;

export function ExpenseTypeChart({ items, totalCents }: ExpenseTypeChartProps) {
  const fixedItem = items.find((item) => item.type === EXPENSE_TYPE.FIXED) ?? {
    type: EXPENSE_TYPE.FIXED,
    totalCents: 0,
    percentage: 0,
  };
  const variableItem = items.find(
    (item) => item.type === EXPENSE_TYPE.VARIABLE,
  ) ?? {
    type: EXPENSE_TYPE.VARIABLE,
    totalCents: 0,
    percentage: 0,
  };

  const fixedWidthPercent =
    totalCents > 0 ? Math.min(100, Math.max(0, fixedItem.percentage)) : 0;
  const variableWidthPercent =
    totalCents > 0 ? Math.max(0, 100 - fixedWidthPercent) : 0;

  return (
    <Card className="gap-y-4">
      <Text className="text-base font-semibold text-foreground">
        Fixos vs Variáveis
      </Text>

      <View
        className="overflow-hidden rounded-full"
        accessibilityLabel={`Fixos ${fixedItem.percentage} por cento e Variáveis ${variableItem.percentage} por cento`}
      >
        <Svg width="100%" height={BAR_HEIGHT} viewBox="0 0 100 12" preserveAspectRatio="none">
          <Rect
            x={0}
            y={0}
            width={100}
            height={BAR_HEIGHT}
            rx={6}
            fill={COLORS.surfaceElevated}
          />
          {fixedWidthPercent > 0 ? (
            <Rect
              x={0}
              y={0}
              width={fixedWidthPercent}
              height={BAR_HEIGHT}
              fill={EXPENSE_TYPE_COLORS[EXPENSE_TYPE.FIXED]}
            />
          ) : null}
          {variableWidthPercent > 0 ? (
            <Rect
              x={fixedWidthPercent}
              y={0}
              width={variableWidthPercent}
              height={BAR_HEIGHT}
              fill={EXPENSE_TYPE_COLORS[EXPENSE_TYPE.VARIABLE]}
            />
          ) : null}
        </Svg>
      </View>

      <View className="flex-row gap-x-3">
        <View className="flex-1 gap-y-1.5 rounded-2xl border border-foreground/10 bg-background/60 p-3.5">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-x-1.5">
              <LockCircle
                size={16}
                color={EXPENSE_TYPE_COLORS[EXPENSE_TYPE.FIXED]}
                variant="Bulk"
              />
              <Text className="text-xs font-medium text-foreground/75">
                Fixos
              </Text>
            </View>
            <Text className="text-xs font-semibold text-foreground/75">
              {fixedItem.percentage}%
            </Text>
          </View>
          <Text className="text-base font-bold text-foreground">
            {formatCurrency(fixedItem.totalCents)}
          </Text>
        </View>

        <View className="flex-1 gap-y-1.5 rounded-2xl border border-foreground/10 bg-background/60 p-3.5">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-x-1.5">
              <Clock
                size={16}
                color={EXPENSE_TYPE_COLORS[EXPENSE_TYPE.VARIABLE]}
                variant="Bulk"
              />
              <Text className="text-xs font-medium text-foreground/75">
                Variáveis
              </Text>
            </View>
            <Text className="text-xs font-semibold text-foreground/75">
              {variableItem.percentage}%
            </Text>
          </View>
          <Text className="text-base font-bold text-foreground">
            {formatCurrency(variableItem.totalCents)}
          </Text>
        </View>
      </View>
    </Card>
  );
}
