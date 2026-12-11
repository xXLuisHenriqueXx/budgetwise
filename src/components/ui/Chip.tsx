import { Pressable, Text, View, type PressableProps } from "react-native";

import { cn } from "@/lib/utils";

export interface ChipProps extends Omit<PressableProps, "children"> {
  label: string;
  selected?: boolean;
  dotColor?: string;
}

export function Chip({
  label,
  selected = false,
  dotColor,
  className,
  accessibilityLabel,
  ...props
}: ChipProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected, disabled: Boolean(props.disabled) }}
      className={cn(
        "min-h-11 flex-row items-center justify-center gap-x-2 rounded-full border px-4 py-2",
        selected
          ? "border-primary bg-primary"
          : "border-foreground/15 bg-card",
        props.disabled && "opacity-50",
        className,
      )}
      {...props}
    >
      {dotColor ? (
        <View
          className="h-2.5 w-2.5 rounded-full"
          style={{ backgroundColor: dotColor }}
        />
      ) : null}
      <Text
        className={cn(
          "text-sm font-medium",
          selected ? "text-foreground" : "text-foreground/85",
        )}
      >
        {label}
      </Text>
    </Pressable>
  );
}
