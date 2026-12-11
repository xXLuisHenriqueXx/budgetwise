import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import {
  digitsToAmountCents,
  formatCurrencyMask,
} from "@/components/expenses/inputMasks";
import { Input } from "@/components/ui/Input";
import { usePreferences } from "@/providers/PreferencesProvider";
import { ValidationError } from "@/services/errors";
import { RADII, TABULAR_NUMS_STYLE } from "@/theme/tokens";
import { formatCentsToInput } from "@/utils/currency";
import {
  divideCentsByTwo,
  evaluateCurrencyExpressionToCents,
} from "@/utils/currencyCalculator";
import { triggerLightImpact, triggerSelectionHaptic } from "@/utils/haptics";

export interface CurrencyInputProps {
  label?: string;
  amountCents: number;
  onChangeAmountCents: (amountCents: number) => void;
  error?: string | null;
  helperText?: string;
  editable?: boolean;
  placeholder?: string;
  enableCalculator?: boolean;
  size?: "default" | "hero";
}

export function CurrencyInput({
  label = "Valor",
  amountCents,
  onChangeAmountCents,
  error,
  helperText,
  editable = true,
  placeholder = "R$ 0,00",
  enableCalculator = false,
  size = "default",
}: CurrencyInputProps) {
  const { theme } = usePreferences();
  const [expressionText, setExpressionText] = useState<string | null>(null);
  const [calcError, setCalcError] = useState<string | null>(null);

  const isExpressionMode = expressionText !== null;
  const displayValue = isExpressionMode
    ? expressionText
    : formatCurrencyMask(amountCents);

  const handleChangeText = (text: string) => {
    setCalcError(null);

    if (isExpressionMode || /[+-]/.test(text)) {
      if (text.trim().length === 0) {
        setExpressionText(null);
        onChangeAmountCents(0);
        return;
      }
      setExpressionText(text);
      return;
    }

    onChangeAmountCents(digitsToAmountCents(text));
  };

  const handleAppendOperator = (operator: "+" | "-") => {
    void triggerSelectionHaptic();
    setCalcError(null);
    if (isExpressionMode) {
      const cleaned = expressionText.replace(/\s*[+-]\s*$/, "");
      setExpressionText(`${cleaned} ${operator} `);
      return;
    }

    const baseText = amountCents > 0 ? formatCentsToInput(amountCents) : "";
    setExpressionText(baseText ? `${baseText} ${operator} ` : "");
  };

  const handleEvaluate = () => {
    if (!isExpressionMode) {
      return;
    }

    void triggerLightImpact();
    try {
      const resultCents = evaluateCurrencyExpressionToCents(expressionText);
      setExpressionText(null);
      setCalcError(null);
      onChangeAmountCents(resultCents);
    } catch (err) {
      if (err instanceof ValidationError) {
        setCalcError(
          err.fieldErrors.amountCents ?? "Conta inválida. Tente novamente.",
        );
      } else {
        setCalcError("Não foi possível calcular o valor.");
      }
    }
  };

  const handleDivideByTwo = () => {
    void triggerSelectionHaptic();
    try {
      setCalcError(null);
      const baseCents = isExpressionMode
        ? evaluateCurrencyExpressionToCents(expressionText)
        : amountCents;
      const halved = divideCentsByTwo(baseCents);
      setExpressionText(null);
      onChangeAmountCents(halved);
    } catch (err) {
      if (err instanceof ValidationError) {
        setCalcError(
          err.fieldErrors.amountCents ?? "Informe um valor maior que zero.",
        );
      } else {
        setCalcError("Não foi possível dividir o valor por 2.");
      }
    }
  };

  return (
    <View className="gap-y-2.5">
      <Input
        label={label}
        value={displayValue}
        onChangeText={handleChangeText}
        placeholder={placeholder}
        keyboardType={isExpressionMode ? "numbers-and-punctuation" : "number-pad"}
        returnKeyType="done"
        onSubmitEditing={isExpressionMode ? handleEvaluate : undefined}
        editable={editable}
        error={calcError ?? error}
        helperText={
          isExpressionMode
            ? "Digite o próximo valor e toque em = para calcular"
            : helperText
        }
        className={
          size === "hero" ? "py-3 text-3xl font-bold tracking-tight" : undefined
        }
        style={TABULAR_NUMS_STYLE}
        accessibilityLabel={`${label}${displayValue ? `, ${displayValue}` : ""}`}
      />

      {enableCalculator && editable ? (
        <View className="flex-row gap-x-2">
          <Pressable
            onPress={() => handleAppendOperator("+")}
            accessibilityRole="button"
            accessibilityLabel="Somar valor"
            className="min-h-12 flex-1 items-center justify-center border"
            style={({ pressed }) => [
              {
                backgroundColor: theme.background,
                borderColor: theme.border,
                borderRadius: RADII.inner,
              },
              pressed && { opacity: 0.78, transform: [{ scale: 0.96 }] },
            ]}
          >
            <Text
              className="text-base font-bold"
              style={{ color: theme.foreground }}
            >
              +
            </Text>
          </Pressable>

          <Pressable
            onPress={() => handleAppendOperator("-")}
            accessibilityRole="button"
            accessibilityLabel="Subtrair valor"
            className="min-h-12 flex-1 items-center justify-center border"
            style={({ pressed }) => [
              {
                backgroundColor: theme.background,
                borderColor: theme.border,
                borderRadius: RADII.inner,
              },
              pressed && { opacity: 0.78, transform: [{ scale: 0.96 }] },
            ]}
          >
            <Text
              className="text-base font-bold"
              style={{ color: theme.foreground }}
            >
              -
            </Text>
          </Pressable>

          <Pressable
            onPress={handleDivideByTwo}
            accessibilityRole="button"
            accessibilityLabel="Dividir valor por dois"
            className="min-h-12 flex-1 items-center justify-center border"
            style={({ pressed }) => [
              {
                backgroundColor: theme.background,
                borderColor: theme.border,
                borderRadius: RADII.inner,
              },
              pressed && { opacity: 0.78, transform: [{ scale: 0.96 }] },
            ]}
          >
            <Text
              className="text-sm font-bold"
              style={[{ color: theme.foreground }, TABULAR_NUMS_STYLE]}
            >
              ÷2
            </Text>
          </Pressable>

          <Pressable
            onPress={handleEvaluate}
            disabled={!isExpressionMode}
            accessibilityRole="button"
            accessibilityLabel="Calcular resultado"
            accessibilityState={{ disabled: !isExpressionMode }}
            className="min-h-12 flex-1 items-center justify-center border"
            style={({ pressed }) => [
              {
                backgroundColor: isExpressionMode
                  ? theme.primary
                  : theme.surfaceElevated,
                borderColor: isExpressionMode ? theme.primary : theme.border,
                borderRadius: RADII.inner,
                opacity: isExpressionMode ? 1 : 0.55,
              },
              pressed && isExpressionMode && {
                opacity: 0.84,
                transform: [{ scale: 0.96 }],
              },
            ]}
          >
            <Text
              className="text-base font-bold"
              style={{
                color: isExpressionMode
                  ? theme.primaryForeground
                  : theme.mutedForeground,
              }}
            >
              =
            </Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}
