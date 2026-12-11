import { Clock, LockCircle, TrendUp } from "iconsax-react-nativejs";
import { Text, View } from "react-native";
import { useCSSVariable } from "uniwind";

import { Card } from "@/components/ui/Card";

import { cn } from "@/lib/utils";
import { formatCurrency } from "@/utils/currency";

interface Props {
  expenses: {
    total: number;
    fixed: number;
    variable: number;
  };
  monthDifference: number;
  isPositive: boolean;
  percentage: number;
}

const GeneralInfo = ({
  expenses,
  monthDifference,
  isPositive,
  percentage,
}: Props) => {
  const primary = useCSSVariable("--color-primary");
  const error = useCSSVariable("--color-error");
  const success = useCSSVariable("--color-success");

  return (
    <Card className="flex-col gap-y-4 p-6">
      <View className="flex-col gap-y-1">
        <Text className="text-sm font-light text-foreground/75">
          Gastos totais desse mês
        </Text>
        <Text className="text-5xl font-medium text-foreground">
          {formatCurrency(expenses.total)}
        </Text>
      </View>

      <View className="flex flex-row items-center gap-x-1">
        <TrendUp
          size={24}
          color={String(!isPositive ? success : error)}
          variant="Bulk"
        />
        <Text className="text-xs text-foreground/75">
          <Text
            className={cn("text-base font-medium", {
              "text-success": !isPositive,
              "text-error": isPositive,
            })}
          >
            {!isPositive ? "+" : "-"}
            {formatCurrency(expenses.variable)}
          </Text>{" "}
          ({percentage}%)
        </Text>
      </View>

      <View className="flex-row gap-x-2 items-center justify-between w-full">
        <Card className="flex-1 items-center justify-center gap-y-1 bg-foreground/2.5 rounded-2xl">
          <View className="absolute bottom-2 right-2">
            <LockCircle size={24} color={String(primary)} variant="Bulk" />
          </View>

          <View className="items-center">
            <Text className="text-lg font-medium text-foreground">
              {formatCurrency(expenses.fixed)}
            </Text>
            <Text className="text-sm text-foreground/75">Fixo</Text>
          </View>
        </Card>

        <Card className="flex-1 items-center gap-y-1 bg-foreground/2.5 rounded-2xl">
          <View className="absolute bottom-2 right-2">
            <Clock size={24} color={String(primary)} variant="Bulk" />
          </View>

          <View className="items-center">
            <Text className="text-lg font-medium text-foreground">
              {formatCurrency(expenses.variable)}
            </Text>
            <Text className="text-sm text-foreground/75">Variável</Text>
          </View>
        </Card>
      </View>
    </Card>
  );
};

export default GeneralInfo;
