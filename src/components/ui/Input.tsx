import * as React from "react";
import {
  Text,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";

import { cn } from "@/lib/utils";
import { COLORS } from "@/theme/tokens";

export interface InputProps extends TextInputProps {
  label?: string;
  error?: string | null;
  helperText?: string;
  leftAdornment?: React.ReactNode;
  rightAdornment?: React.ReactNode;
  containerClassName?: string;
}

export const Input = React.forwardRef<
  React.ComponentRef<typeof TextInput>,
  InputProps
>(
  (
    {
      label,
      error,
      helperText,
      leftAdornment,
      rightAdornment,
      className,
      containerClassName,
      editable = true,
      accessibilityLabel,
      placeholderTextColor,
      ...props
    },
    ref,
  ) => {
    return (
      <View className={cn("gap-y-1.5", containerClassName)}>
        {label ? (
          <Text className="text-sm font-medium text-foreground">{label}</Text>
        ) : null}

        <View
          className={cn(
            "min-h-12 flex-row items-center gap-x-2 rounded-2xl border bg-background px-3.5",
            error ? "border-error" : "border-foreground/15",
            !editable && "opacity-60",
          )}
        >
          {leftAdornment ? <View>{leftAdornment}</View> : null}

          <TextInput
            ref={ref}
            editable={editable}
            accessibilityLabel={accessibilityLabel ?? label ?? props.placeholder}
            placeholderTextColor={placeholderTextColor ?? COLORS.mutedForeground}
            className={cn(
              "flex-1 py-2.5 text-base text-foreground",
              className,
            )}
            {...props}
          />

          {rightAdornment ? <View>{rightAdornment}</View> : null}
        </View>

        {error ? (
          <Text
            accessibilityLiveRegion="polite"
            className="text-xs font-medium text-error"
          >
            {error}
          </Text>
        ) : helperText ? (
          <Text className="text-xs text-foreground/65">{helperText}</Text>
        ) : null}
      </View>
    );
  },
);
Input.displayName = "Input";
