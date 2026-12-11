import { InfoCircle, Minus, TrendDown, TrendUp } from "iconsax-react-nativejs";
import { Text, View } from "react-native";

import { Card } from "@/components/ui/Card";
import type { MonthlySummary } from "@/domain/types";
import { cn } from "@/lib/utils";
import { COLORS } from "@/theme/tokens";
import { formatMonthlyComparison } from "@/utils/comparison";
import { formatCurrency } from "@/utils/currency";

export interface MonthlySummaryCardProps {
  summary: MonthlySummary;
}

export function MonthlySummaryCard({ summary }: MonthlySummaryCardProps) {
  const comparison = formatMonthlyComparison(summary);
  const formattedTotal = formatCurrency(summary.totalCents);

  return (
    <Card className="gap-y-3">
      <View className="gap-y-1">
        <Text className="text-sm font-medium text-foreground/70">
          Total gasto no mês
        </Text>
        <Text
          accessibilityLabel={`Total gasto no mês: ${formattedTotal}`}
          className="text-4xl font-bold tracking-tight text-foreground"
        >
          {formattedTotal}
        </Text>
      </View>

      {comparison ? (
        <View className="flex-row flex-wrap items-center gap-2">
          <View
            accessibilityLabel={comparison.text}
            className={cn(
              "flex-row items-center gap-x-1.5 rounded-full px-3 py-1.5",
              comparison.trend === "up" && "bg-error/15",
              comparison.trend === "down" && "bg-success/15",
              (comparison.trend === "equal" ||
                comparison.trend === "no-baseline") &&
                "bg-foreground/10",
            )}
          >
            {comparison.trend === "up" ? (
              <TrendUp size={16} color={COLORS.error} variant="Bold" />
            ) : comparison.trend === "down" ? (
              <TrendDown size={16} color={COLORS.success} variant="Bold" />
            ) : comparison.trend === "equal" ? (
              <Minus size={16} color={COLORS.foreground} variant="Linear" />
            ) : (
              <InfoCircle
                size={16}
                color={COLORS.mutedForeground}
                variant="Linear"
              />
            )}

            <Text
              className={cn(
                "text-xs font-semibold",
                comparison.trend === "up" && "text-error",
                comparison.trend === "down" && "text-success",
                (comparison.trend === "equal" ||
                  comparison.trend === "no-baseline") &&
                  "text-foreground/80",
              )}
            >
              {comparison.text}
            </Text>
          </View>

          {summary.previousMonthTotalCents > 0 ? (
            <Text className="text-xs text-foreground/60">
              ({formatCurrency(summary.previousMonthTotalCents)})
            </Text>
          ) : null}
        </View>
      ) : null}
    </Card>
  );
}
