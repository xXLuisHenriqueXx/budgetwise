import { Text, View } from "react-native";
import Svg, { Circle, G } from "react-native-svg";

import { Card } from "@/components/ui/Card";
import type { CategorySummaryItem } from "@/domain/types";
import { usePreferences } from "@/providers/PreferencesProvider";
import { getCategoryColor, TABULAR_NUMS_STYLE } from "@/theme/tokens";
import { formatCurrency } from "@/utils/currency";

export interface CategoryBreakdownChartProps {
  items: CategorySummaryItem[];
  totalCents: number;
}

const CHART_SIZE = 148;
const STROKE_WIDTH = 18;
const RADIUS = (CHART_SIZE - STROKE_WIDTH) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

interface DonutSegment {
  item: CategorySummaryItem;
  color: string;
  strokeDasharray: string;
  strokeDashoffset: number;
}

function buildDonutSegments(
  items: CategorySummaryItem[],
  totalCents: number,
): DonutSegment[] {
  return items.reduce<{ segments: DonutSegment[]; offsetFraction: number }>(
    (acc, item, index) => {
      const rawFraction = totalCents > 0 ? item.totalCents / totalCents : 0;
      const fraction = Number.isFinite(rawFraction)
        ? Math.max(0, rawFraction)
        : 0;
      const strokeLength = fraction * CIRCUMFERENCE;
      const strokeDashoffset = -acc.offsetFraction * CIRCUMFERENCE;

      acc.segments.push({
        item,
        color: getCategoryColor(item.categoryId, index),
        strokeDasharray: `${strokeLength} ${CIRCUMFERENCE}`,
        strokeDashoffset,
      });

      return {
        segments: acc.segments,
        offsetFraction: acc.offsetFraction + fraction,
      };
    },
    { segments: [], offsetFraction: 0 },
  ).segments;
}

export function CategoryBreakdownChart({
  items,
  totalCents,
}: CategoryBreakdownChartProps) {
  const { theme, maskCurrency } = usePreferences();

  if (items.length === 0 || totalCents <= 0) {
    return (
      <Card className="gap-y-2">
        <Text
          className="text-base font-semibold"
          style={{ color: theme.foreground }}
        >
          Por categoria
        </Text>
        <Text className="text-sm leading-5" style={{ color: theme.mutedForeground }}>
          Ainda não há gastos neste mês para montar o gráfico.
        </Text>
      </Card>
    );
  }

  const segments = buildDonutSegments(items, totalCents);

  return (
    <Card className="gap-y-4">
      <View className="flex-row items-center justify-between">
        <Text
          className="text-base font-semibold"
          style={{ color: theme.foreground }}
        >
          Por categoria
        </Text>
        <Text
          className="text-xs font-medium"
          style={[{ color: theme.mutedForeground }, TABULAR_NUMS_STYLE]}
        >
          {items.length} {items.length === 1 ? "categoria" : "categorias"}
        </Text>
      </View>

      <View className="items-center justify-center py-1">
        <View
          className="items-center justify-center"
          style={{ width: CHART_SIZE, height: CHART_SIZE }}
          accessibilityLabel={`Distribuição de gastos entre ${items.length} categorias`}
        >
          <Svg width={CHART_SIZE} height={CHART_SIZE}>
            <G rotation={-90} origin={`${CHART_SIZE / 2}, ${CHART_SIZE / 2}`}>
              <Circle
                cx={CHART_SIZE / 2}
                cy={CHART_SIZE / 2}
                r={RADIUS}
                stroke={theme.surfaceElevated}
                strokeWidth={STROKE_WIDTH}
                fill="none"
              />
              {segments.map((segment) => (
                <Circle
                  key={segment.item.categoryId}
                  cx={CHART_SIZE / 2}
                  cy={CHART_SIZE / 2}
                  r={RADIUS}
                  stroke={segment.color}
                  strokeWidth={STROKE_WIDTH}
                  strokeDasharray={segment.strokeDasharray}
                  strokeDashoffset={segment.strokeDashoffset}
                  strokeLinecap="butt"
                  fill="none"
                />
              ))}
            </G>
          </Svg>

          <View className="absolute items-center px-3">
            <Text className="text-xs" style={{ color: theme.mutedForeground }}>
              Total
            </Text>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              className="text-sm font-bold"
              style={[{ color: theme.foreground }, TABULAR_NUMS_STYLE]}
            >
              {maskCurrency(formatCurrency(totalCents))}
            </Text>
          </View>
        </View>
      </View>

      <View className="gap-y-2.5">
        {segments.map(({ item, color }) => (
          <View
            key={item.categoryId}
            className="flex-row items-center justify-between gap-x-3"
          >
            <View className="flex-1 flex-row items-center gap-x-2.5">
              <View
                className="h-3 w-3 rounded-full"
                style={{ backgroundColor: color }}
              />
              <Text
                numberOfLines={1}
                className="flex-1 text-sm font-medium"
                style={{ color: theme.foreground }}
              >
                {item.categoryName}
              </Text>
            </View>

            <View className="flex-row items-center gap-x-2">
              <Text
                className="text-sm font-semibold"
                style={[{ color: theme.foreground }, TABULAR_NUMS_STYLE]}
              >
                {maskCurrency(formatCurrency(item.totalCents))}
              </Text>
              <Text
                className="w-10 text-right text-xs font-medium"
                style={[{ color: theme.mutedForeground }, TABULAR_NUMS_STYLE]}
              >
                {item.percentage}%
              </Text>
            </View>
          </View>
        ))}
      </View>
    </Card>
  );
}
