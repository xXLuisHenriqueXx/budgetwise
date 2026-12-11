import { TrendDown, TrendUp } from "iconsax-react-nativejs";
import { Text, View } from "react-native";

import { Card } from "@/components/ui/Card";
import type { MonthlySummary } from "@/domain/types";
import { cn } from "@/lib/utils";
import { COLORS } from "@/theme/tokens";
import { formatCurrency } from "@/utils/currency";

export interface MonthlySummaryCardProps {
  summary: MonthlySummary;
}

export function MonthlySummaryCard({ summary }: MonthlySummaryCardProps) {
  const variation = summary.variationPercentage;
  const isIncrease = variation !== null && variation > 0;
  const isDecrease = variation !== null && variation < 0;

  return (
    <Card className="gap-y-3">
      <View className="gap-y-1">
        <Text className="text-sm font-medium text-foreground/70">
          Total gasto no mês
        </Text>
        <Text
          accessibilityLabel={`Total gasto no mês: ${formatCurrency(summary.totalCents)}`}
          className="text-4xl font-bold tracking-tight text-foreground"
        >
          {formatCurrency(summary.totalCents)}
        </Text>
      </View>

      {variation !== null ? (
        <View className="flex-row items-center gap-x-2">
          <View
            className={cn(
              "flex-row items-center gap-x-1.5 rounded-full px-3 py-1",
              isIncrease && "bg-error/15",
              isDecrease && "bg-success/15",
              !isIncrease && !isDecrease && "bg-foreground/10",
            )}
          >
            {isIncrease ? (
              <TrendUp size={16} color={COLORS.error} variant="Bold" />
            ) : isDecrease ? (
              <TrendDown size={16} color={COLORS.success} variant="Bold" />
            ) : null}
            <Text
              className={cn(
                "text-xs font-semibold",
                isIncrease && "text-error",
                isDecrease && "text-success",
                !isIncrease && !isDecrease && "text-foreground/80",
              )}
            >
              {isIncrease
                ? `+${variation}% vs mês anterior`
                : isDecrease
                  ? `${variation}% vs mês anterior`
                  : "0% vs mês anterior"}
            </Text>
          </View>
          <Text className="text-xs text-foreground/60">
            ({formatCurrency(summary.previousMonthTotalCents)})
          </Text>
        </View>
      ) : (
        <Text className="text-xs text-foreground/60">
          Sem base no mês anterior para comparação
        </Text>
      )}
    </Card>
  );
}
