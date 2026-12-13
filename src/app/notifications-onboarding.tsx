import { useRouter, type Href } from "expo-router";
import {
  CalendarTick,
  Clock,
  NotificationBing,
  ShieldTick,
} from "iconsax-react-nativejs";
import { useEffect, useRef, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Button, Card } from "@/components/ui";
import { useNotifications } from "@/hooks";
import { usePreferences } from "@/providers/PreferencesProvider";
import { RADII } from "@/theme/tokens";
import {
  triggerSelectionHaptic,
  triggerSuccessHaptic,
  triggerWarningHaptic,
} from "@/utils/haptics";

export default function NotificationsOnboardingScreen() {
  const router = useRouter();
  const { theme, setNotificationsOnboardingSeen } = usePreferences();
  const { isRequestingPermission, enableNotifications } = useNotifications();
  const [isSkipping, setIsSkipping] = useState(false);
  const [deniedNotice, setDeniedNotice] = useState<string | null>(null);
  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  const isBusy =
    isRequestingPermission || isSkipping || deniedNotice !== null;

  const handleEnable = async () => {
    try {
      const result = await enableNotifications();
      await setNotificationsOnboardingSeen(true);

      if (result.granted) {
        void triggerSuccessHaptic();
        router.replace("/" as Href);
        return;
      }

      void triggerWarningHaptic();
      setDeniedNotice(
        "Sem problema! Você pode ativar os lembretes depois em Preferências.",
      );
      redirectTimerRef.current = setTimeout(() => {
        router.replace("/" as Href);
      }, 1500);
    } catch (error) {
      if (__DEV__) {
        console.warn("Erro ao ativar lembretes no onboarding:", error);
      }
      await setNotificationsOnboardingSeen(true);
      setDeniedNotice(
        "Não foi possível configurar agora. Você pode ativar os lembretes em Preferências.",
      );
      redirectTimerRef.current = setTimeout(() => {
        router.replace("/" as Href);
      }, 1500);
    }
  };

  const handleSkip = async () => {
    try {
      setIsSkipping(true);
      void triggerSelectionHaptic();
      await setNotificationsOnboardingSeen(true);
      router.replace("/" as Href);
    } finally {
      setIsSkipping(false);
    }
  };

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: theme.background }}
      edges={["top", "bottom"]}
    >
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 28,
          paddingBottom: 24,
          flexGrow: 1,
          justifyContent: "space-between",
          gap: 24,
        }}
      >
        <View className="gap-y-6">
          <View className="items-center gap-y-4 pt-4">
            <View
              className="h-20 w-20 items-center justify-center rounded-full"
              style={{ backgroundColor: theme.primarySoft }}
            >
              <NotificationBing
                size={36}
                color={theme.primary}
                variant="Bulk"
              />
            </View>

            <View className="items-center gap-y-2 px-2">
              <Text
                accessibilityRole="header"
                className="text-center text-2xl font-bold tracking-tight"
                style={{ color: theme.foreground }}
              >
                Quer receber avisos antes das contas vencerem?
              </Text>
              <Text
                className="max-w-sm text-center text-sm leading-5"
                style={{ color: theme.mutedForeground }}
              >
                Ative lembretes locais para acompanhar suas assinaturas e gastos
                futuros com tranquilidade.
              </Text>
            </View>
          </View>

          <Card className="gap-y-4">
            <View className="flex-row items-start gap-x-3.5">
              <View
                className="mt-0.5 h-10 w-10 items-center justify-center"
                style={{
                  backgroundColor: theme.primarySoft,
                  borderRadius: RADII.inner,
                }}
              >
                <CalendarTick size={20} color={theme.primary} variant="Bulk" />
              </View>
              <View className="flex-1 gap-y-0.5">
                <Text
                  className="text-sm font-semibold"
                  style={{ color: theme.foreground }}
                >
                  Evite esquecer assinaturas e contas do mês
                </Text>
                <Text
                  className="text-xs leading-4"
                  style={{ color: theme.mutedForeground }}
                >
                  Receba um aviso antecipado dos seus gastos fixos e contas com
                  data futura.
                </Text>
              </View>
            </View>

            <View className="flex-row items-start gap-x-3.5">
              <View
                className="mt-0.5 h-10 w-10 items-center justify-center"
                style={{
                  backgroundColor: theme.primarySoft,
                  borderRadius: RADII.inner,
                }}
              >
                <Clock size={20} color={theme.primary} variant="Bulk" />
              </View>
              <View className="flex-1 gap-y-0.5">
                <Text
                  className="text-sm font-semibold"
                  style={{ color: theme.foreground }}
                >
                  Você escolhe quantos dias antes e o horário do aviso
                </Text>
                <Text
                  className="text-xs leading-4"
                  style={{ color: theme.mutedForeground }}
                >
                  Ajuste tudo facilmente em Preferências quando quiser.
                </Text>
              </View>
            </View>

            <View className="flex-row items-start gap-x-3.5">
              <View
                className="mt-0.5 h-10 w-10 items-center justify-center"
                style={{
                  backgroundColor: theme.primarySoft,
                  borderRadius: RADII.inner,
                }}
              >
                <ShieldTick size={20} color={theme.primary} variant="Bulk" />
              </View>
              <View className="flex-1 gap-y-0.5">
                <Text
                  className="text-sm font-semibold"
                  style={{ color: theme.foreground }}
                >
                  Funciona offline no seu aparelho, sem spam
                </Text>
                <Text
                  className="text-xs leading-4"
                  style={{ color: theme.mutedForeground }}
                >
                  Gastos do mesmo dia são agrupados em um único lembrete e
                  respeitam o modo privacidade.
                </Text>
              </View>
            </View>
          </Card>

          {deniedNotice ? (
            <View
              className="px-4 py-3.5"
              style={{
                backgroundColor: theme.surfaceElevated,
                borderRadius: RADII.control,
              }}
            >
              <Text
                accessibilityLiveRegion="polite"
                className="text-center text-sm font-medium"
                style={{ color: theme.foreground }}
              >
                {deniedNotice}
              </Text>
            </View>
          ) : null}
        </View>

        <View className="gap-y-3 pt-2">
          <Button
            label="Ativar lembretes"
            loading={isRequestingPermission}
            disabled={isBusy && !isRequestingPermission}
            onPress={() => void handleEnable()}
          />
          <Button
            label="Agora não"
            variant="ghost"
            disabled={isBusy}
            onPress={() => void handleSkip()}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
