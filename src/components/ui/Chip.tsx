import {
  Pressable,
  Text,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { cn } from "@/lib/utils";
import { usePreferences } from "@/providers/PreferencesProvider";
import { RADII } from "@/theme/tokens";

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
  style,
  accessibilityLabel,
  ...props
}: ChipProps) {
  const { theme } = usePreferences();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected, disabled: Boolean(props.disabled) }}
      className={cn(
        "min-h-11 flex-row items-center justify-center gap-x-2 border px-4 py-2",
        props.disabled && "opacity-50",
        className,
      )}
      style={(state) => {
        const resolvedStyle = typeof style === "function" ? style(state) : style;
        return [
          {
            backgroundColor: selected ? theme.primary : theme.surface,
            borderColor: selected ? theme.primary : theme.border,
            borderRadius: RADII.pill,
          },
          resolvedStyle,
          state.pressed && { opacity: 0.84, transform: [{ scale: 0.98 }] },
        ] as StyleProp<ViewStyle>;
      }}
      {...props}
    >
      {dotColor ? (
        <View
          className="h-2.5 w-2.5 rounded-full"
          style={{ backgroundColor: dotColor }}
        />
      ) : null}
      <Text
        className="text-sm font-medium"
        style={{ color: selected ? theme.primaryForeground : theme.foreground }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
