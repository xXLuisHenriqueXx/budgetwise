import { Input } from "@/components/ui/Input";
import {
  digitsToAmountCents,
  formatCurrencyMask,
} from "@/components/expenses/inputMasks";

export interface CurrencyInputProps {
  label?: string;
  amountCents: number;
  onChangeAmountCents: (amountCents: number) => void;
  error?: string | null;
  helperText?: string;
  editable?: boolean;
  placeholder?: string;
}

export function CurrencyInput({
  label = "Valor",
  amountCents,
  onChangeAmountCents,
  error,
  helperText,
  editable = true,
  placeholder = "R$ 0,00",
}: CurrencyInputProps) {
  const displayValue = formatCurrencyMask(amountCents);

  const handleChangeText = (text: string) => {
    onChangeAmountCents(digitsToAmountCents(text));
  };

  return (
    <Input
      label={label}
      value={displayValue}
      onChangeText={handleChangeText}
      placeholder={placeholder}
      keyboardType="number-pad"
      returnKeyType="done"
      editable={editable}
      error={error}
      helperText={helperText}
      accessibilityLabel={`${label}${displayValue ? `, ${displayValue}` : ""}`}
    />
  );
}
