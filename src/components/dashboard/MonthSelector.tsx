import { ArrowLeft2, ArrowRight2 } from "iconsax-react-nativejs";
import { Pressable, Text, View } from "react-native";

import { COLORS } from "@/theme/tokens";

export interface MonthSelectorProps {
  monthLabel: string;
  isCurrentMonth: boolean;
  onPrevious: () => void;
  onNext: () => void;
  onGoToCurrent: () => void;
}

export function MonthSelector({
  monthLabel,
  isCurrentMonth,
  onPrevious,
  onNext,
  onGoToCurrent,
}: MonthSelectorProps) {
  return (
    <View className="gap-y-2">
      <View className="flex-row items-center justify-between rounded-2xl border border-foreground/10 bg-card px-2 py-1.5">
        <Pressable
          onPress={onPrevious}
          accessibilityRole="button"
          accessibilityLabel="Mês anterior"
          className="h-11 w-11 items-center justify-center rounded-xl active:bg-foreground/10"
        >
          <ArrowLeft2 size={20} color={COLORS.foreground} variant="Linear" />
        </Pressable>

        <View className="flex-1 items-center px-2">
          <Text
            accessibilityRole="header"
            className="text-base font-semibold text-foreground"
          >
            {monthLabel}
          </Text>
        </View>

        <Pressable
          onPress={onNext}
          accessibilityRole="button"
          accessibilityLabel="Próximo mês"
          className="h-11 w-11 items-center justify-center rounded-xl active:bg-foreground/10"
        >
          <ArrowRight2 size={20} color={COLORS.foreground} variant="Linear" />
        </Pressable>
      </View>

      {!isCurrentMonth ? (
        <View className="items-center">
          <Pressable
            onPress={onGoToCurrent}
            accessibilityRole="button"
            accessibilityLabel="Voltar para o mês atual"
            className="min-h-11 items-center justify-center rounded-full px-4 py-1.5 active:bg-foreground/10"
          >
            <Text className="text-xs font-semibold text-primary">
              Voltar para o mês atual
            </Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}
