import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

function isHapticsSupported(): boolean {
  return Platform.OS === "ios" || Platform.OS === "android";
}

/**
 * Feedback tátil leve para seleções (troca de mês, chips, privacidade, calculadora).
 * Faz fallback silencioso em ambientes sem suporte (web, emuladores, testes).
 */
export async function triggerSelectionHaptic(): Promise<void> {
  if (!isHapticsSupported()) return;
  try {
    await Haptics.selectionAsync();
  } catch (error) {
    if (__DEV__) {
      console.warn("Haptics selection unavailable:", error);
    }
  }
}

export async function triggerLightImpact(): Promise<void> {
  if (!isHapticsSupported()) return;
  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } catch (error) {
    if (__DEV__) {
      console.warn("Haptics impact unavailable:", error);
    }
  }
}

export async function triggerSuccessHaptic(): Promise<void> {
  if (!isHapticsSupported()) return;
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch (error) {
    if (__DEV__) {
      console.warn("Haptics notification unavailable:", error);
    }
  }
}

export async function triggerWarningHaptic(): Promise<void> {
  if (!isHapticsSupported()) return;
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  } catch (error) {
    if (__DEV__) {
      console.warn("Haptics warning unavailable:", error);
    }
  }
}
