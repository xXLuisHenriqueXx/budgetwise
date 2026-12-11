import {
  InfoCircle,
  Minus,
  TrendDown,
  TrendUp,
  Wallet2,
  Warning2,
} from "iconsax-react-nativejs";
import { Text, View } from "react-native";

import { Card } from "@/components/ui/Card";
import type { MonthlySummary } from "@/domain/types";
import { usePreferences } from "@/providers/PreferencesProvider";
import { RADII, TABULAR_NUMS_STYLE } from "@/theme/tokens";
import { calculateBudgetProgress } from "@/utils/calculations";
import { formatMonthlyComparison } from "@/utils/comparison";
import { formatCurrency } from "@/utils/currency";

export interface MonthlySummaryCardProps {
  summary: MonthlySummary;
}

export function MonthlySummaryCard({ summary }: MonthlySummaryCardProps) {
  const { theme, maskCurrency, monthlyBudgetLimitCents } = usePreferences();
  const comparison = formatMonthlyComparison(summary);
  const formattedTotal = maskCurrency(formatCurrency(summary.totalCents));

  const budgetProgress =
    monthlyBudgetLimitCents && monthlyBudgetLimitCents > 0
      ? calculateBudgetProgress(summary.totalCents, monthlyBudgetLimitCents)
      : null;

  const progressFillPercent = budgetProgress
    ? Math.min(100, Math.max(0, budgetProgress.percentage))
    : 0;

  return (
    <Card className="gap-y-4">
      <View className="gap-y-1">
        <Text
          className="text-sm font-medium"
          style={{ color: theme.mutedForeground }}
        >
          Total gasto no mês
        </Text>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          accessibilityLabel={`Total gasto no mês: ${formattedTotal}`}
          className="text-4xl font-bold tracking-tight"
          style={[{ color: theme.foreground }, TABULAR_NUMS_STYLE]}
        >
          {formattedTotal}
        </Text>

        {summary.dailyAverageCents !== null ? (
          <Text
            className="pt-0.5 text-xs font-medium"
            style={[{ color: theme.mutedForeground }, TABULAR_NUMS_STYLE]}
          >
            Média de {maskCurrency(formatCurrency(summary.dailyAverageCents))} por dia
          </Text>
        ) : null}
      </View>

      {comparison ? (
        <View className="flex-row flex-wrap items-center gap-2">
          <View
            accessibilityLabel={comparison.text}
            className="flex-row items-center gap-x-1.5 rounded-full px-3 py-1.5"
            style={{
              backgroundColor:
                comparison.trend === "up"
                  ? theme.errorSoft
                  : comparison.trend === "down"
                    ? theme.successSoft
                    : theme.surfaceElevated,
            }}
          >
            {comparison.trend === "up" ? (
              <TrendUp size={15} color={theme.error} variant="Bold" />
            ) : comparison.trend === "down" ? (
              <TrendDown size={15} color={theme.success} variant="Bold" />
            ) : comparison.trend === "equal" ? (
              <Minus size={15} color={theme.foreground} variant="Linear" />
            ) : (
              <InfoCircle
                size={15}
                color={theme.mutedForeground}
                variant="Linear"
              />
            )}

            <Text
              className="text-xs font-semibold"
              style={[
                {
                  color:
                    comparison.trend === "up"
                      ? theme.error
                      : comparison.trend === "down"
                        ? theme.success
                        : theme.foreground,
                },
                TABULAR_NUMS_STYLE,
              ]}
            >
              {comparison.text}
            </Text>
          </View>

          {summary.previousMonthTotalCents > 0 ? (
            <Text
              className="text-xs"
              style={[{ color: theme.mutedForeground }, TABULAR_NUMS_STYLE]}
            >
              Mês anterior: {maskCurrency(formatCurrency(summary.previousMonthTotalCents))}
            </Text>
          ) : null}
        </View>
      ) : null}

      {budgetProgress && monthlyBudgetLimitCents ? (
        <View
          className="gap-y-2.5 p-3.5"
          style={{
            backgroundColor: budgetProgress.isExceeded
              ? theme.errorSoft
              : theme.background,
            borderRadius: RADII.inner,
          }}
        >
          <View className="flex-row items-center justify-between gap-x-2">
            <View className="flex-1 flex-row items-center gap-x-1.5">
              {budgetProgress.isExceeded ? (
                <Warning2 size={16} color={theme.error} variant="Bold" />
              ) : (
                <Wallet2 size={16} color={theme.primary} variant="Bold" />
              )}
              <Text
                className="flex-1 text-xs font-semibold"
                style={[
                  {
                    color: budgetProgress.isExceeded
                      ? theme.error
                      : theme.foreground,
                  },
                  TABULAR_NUMS_STYLE,
                ]}
              >
                {budgetProgress.isExceeded
                  ? `Passou do teto em ${maskCurrency(formatCurrency(budgetProgress.exceededCents))}`
                  : `${budgetProgress.percentage}% do teto · restam ${maskCurrency(formatCurrency(budgetProgress.remainingCents))}`}
              </Text>
            </View>
            <Text
              className="text-xs font-medium"
              style={[{ color: theme.mutedForeground }, TABULAR_NUMS_STYLE]}
            >
              {maskCurrency(formatCurrency(monthlyBudgetLimitCents))}
            </Text>
          </View>

          <View
            className="h-2 w-full overflow-hidden rounded-full"
            style={{ backgroundColor: theme.surfaceElevated }}
          >
            <View
              className="h-full rounded-full"
              style={{
                width: `${progressFillPercent}%`,
                backgroundColor: budgetProgress.isExceeded
                  ? theme.error
                  : budgetProgress.percentage >= 85
                    ? theme.alert
                    : theme.primary,
              }}
            />
          </View>
        </View>
      ) : null}
    </Card>
  );
}
