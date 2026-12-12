import { Clock, LockCircle } from "iconsax-react-nativejs";
import { Text, View } from "react-native";
import Svg, { Rect } from "react-native-svg";

import { Card } from "@/components/ui/Card";
import { EXPENSE_TYPE } from "@/domain/constants/expense";
import type { TypeSummaryItem } from "@/domain/types";
import { usePreferences } from "@/providers/PreferencesProvider";
import {
  getExpenseTypeColor,
  RADII,
  TABULAR_NUMS_STYLE,
} from "@/theme/tokens";
import { formatCurrency } from "@/utils/currency";

export interface ExpenseTypeChartProps {
  items: TypeSummaryItem[];
  totalCents: number;
}

const BAR_HEIGHT = 10;

export function ExpenseTypeChart({ items, totalCents }: ExpenseTypeChartProps) {
  const { theme, maskCurrency } = usePreferences();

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
    totalCents > 0 && Number.isFinite(fixedItem.percentage)
      ? Math.min(100, Math.max(0, fixedItem.percentage))
      : 0;
  const variableWidthPercent =
    totalCents > 0 ? Math.max(0, 100 - fixedWidthPercent) : 0;

  const fixedColor = getExpenseTypeColor(EXPENSE_TYPE.FIXED, theme);
  const variableColor = getExpenseTypeColor(EXPENSE_TYPE.VARIABLE, theme);

  return (
    <Card className="gap-y-4">
      <Text
        className="text-base font-semibold"
        style={{ color: theme.foreground }}
      >
        Fixos e dia a dia
      </Text>

      <View
        className="overflow-hidden rounded-full"
        style={{ width: "100%", height: BAR_HEIGHT }}
        accessibilityLabel={`Fixos ${fixedItem.percentage} por cento e Dia a dia ${variableItem.percentage} por cento`}
      >
        <Svg
          width="100%"
          height={BAR_HEIGHT}
          viewBox={`0 0 100 ${BAR_HEIGHT}`}
          preserveAspectRatio="none"
        >
          <Rect
            x={0}
            y={0}
            width={100}
            height={BAR_HEIGHT}
            rx={5}
            fill={theme.surfaceElevated}
          />
          {fixedWidthPercent > 0 ? (
            <Rect
              x={0}
              y={0}
              width={fixedWidthPercent}
              height={BAR_HEIGHT}
              fill={fixedColor}
            />
          ) : null}
          {variableWidthPercent > 0 ? (
            <Rect
              x={fixedWidthPercent}
              y={0}
              width={variableWidthPercent}
              height={BAR_HEIGHT}
              fill={variableColor}
            />
          ) : null}
        </Svg>
      </View>

      <View className="flex-row gap-x-3">
        <View
          className="flex-1 gap-y-1.5 p-3.5"
          style={{
            backgroundColor: theme.background,
            borderRadius: RADII.inner,
          }}
        >
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-x-1.5">
              <LockCircle size={15} color={fixedColor} variant="Bulk" />
              <Text
                className="text-xs font-medium"
                style={{ color: theme.mutedForeground }}
              >
                Fixos
              </Text>
            </View>
            <Text
              className="text-xs font-semibold"
              style={[{ color: theme.mutedForeground }, TABULAR_NUMS_STYLE]}
            >
              {fixedItem.percentage}%
            </Text>
          </View>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            className="text-base font-bold"
            style={[{ color: theme.foreground }, TABULAR_NUMS_STYLE]}
          >
            {maskCurrency(formatCurrency(fixedItem.totalCents))}
          </Text>
        </View>

        <View
          className="flex-1 gap-y-1.5 p-3.5"
          style={{
            backgroundColor: theme.background,
            borderRadius: RADII.inner,
          }}
        >
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-x-1.5">
              <Clock size={15} color={variableColor} variant="Bulk" />
              <Text
                className="text-xs font-medium"
                style={{ color: theme.mutedForeground }}
              >
                Dia a dia
              </Text>
            </View>
            <Text
              className="text-xs font-semibold"
              style={[{ color: theme.mutedForeground }, TABULAR_NUMS_STYLE]}
            >
              {variableItem.percentage}%
            </Text>
          </View>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            className="text-base font-bold"
            style={[{ color: theme.foreground }, TABULAR_NUMS_STYLE]}
          >
            {maskCurrency(formatCurrency(variableItem.totalCents))}
          </Text>
        </View>
      </View>
    </Card>
  );
}
