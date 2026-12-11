import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useCSSVariable } from "uniwind";

import GeneralInfo from "./_components/GeneralInfo";

import { getGreetings } from "@/utils/getGreetings";

export default function HomeScreen() {
  const { text, icon: Icon } = getGreetings();
  const primary = useCSSVariable("--color-primary");

  return (
    <View className="flex-1 px-4 py-8 bg-background">
      <SafeAreaView>
        <View className="flex-col gap-y-8">
          <View className="flex flex-row items-center gap-x-2">
            <Icon size={24} color={String(primary)} variant="Bulk" />
            <Text className="text-2xl font-bold text-foreground">{`${text} usuário!`}</Text>
          </View>

          <GeneralInfo
            expenses={{
              total: 520000,
              fixed: 10,
              variable: 10,
            }}
            monthDifference={10}
            isPositive={true}
            percentage={10}
          />
        </View>
      </SafeAreaView>
    </View>
  );
}
