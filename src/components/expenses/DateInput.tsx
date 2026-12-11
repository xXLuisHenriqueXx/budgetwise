import { useState } from "react";
import { Pressable, Text } from "react-native";

import {
  applyDateMask,
  displayDateToIsoDate,
  isoDateToDisplayDate,
} from "@/components/expenses/inputMasks";
import { Input } from "@/components/ui/Input";
import type { IsoDateString } from "@/domain/types";
import { usePreferences } from "@/providers/PreferencesProvider";
import { RADII, TABULAR_NUMS_STYLE } from "@/theme/tokens";
import { getTodayIsoDate, isValidIsoDate } from "@/utils/dates";
import { triggerSelectionHaptic } from "@/utils/haptics";

export interface DateInputProps {
  label?: string;
  value: IsoDateString;
  onChange: (isoDate: IsoDateString) => void;
  error?: string | null;
  helperText?: string;
  editable?: boolean;
}

export function DateInput({
  label = "Data",
  value,
  onChange,
  error,
  helperText = "Dia/Mês/Ano",
  editable = true,
}: DateInputProps) {
  const { theme } = usePreferences();
  const [draftText, setDraftText] = useState<string | null>(null);

  const displayValue =
    draftText !== null
      ? draftText
      : isValidIsoDate(value)
        ? isoDateToDisplayDate(value)
        : value;

  const handleChangeText = (raw: string) => {
    const masked = applyDateMask(raw);
    const isoDate = displayDateToIsoDate(masked);

    if (isoDate) {
      setDraftText(null);
      onChange(isoDate);
      return;
    }

    setDraftText(masked);
    onChange(masked);
  };

  const handleSetToday = () => {
    void triggerSelectionHaptic();
    setDraftText(null);
    onChange(getTodayIsoDate());
  };

  return (
    <Input
      label={label}
      value={displayValue}
      onChangeText={handleChangeText}
      placeholder="DD/MM/AAAA"
      keyboardType="number-pad"
      maxLength={10}
      editable={editable}
      error={error}
      helperText={helperText}
      style={TABULAR_NUMS_STYLE}
      accessibilityLabel={`${label}, ${displayValue || "vazio"}`}
      rightAdornment={
        editable ? (
          <Pressable
            onPress={handleSetToday}
            accessibilityRole="button"
            accessibilityLabel="Preencher com a data de hoje"
            className="min-h-11 items-center justify-center px-3"
            style={({ pressed }) => [
              { borderRadius: RADII.inner },
              pressed && { backgroundColor: theme.primarySoft },
            ]}
          >
            <Text
              className="text-xs font-semibold"
              style={{ color: theme.primary }}
            >
              Hoje
            </Text>
          </Pressable>
        ) : null
      }
    />
  );
}
