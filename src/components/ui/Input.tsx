import * as React from "react";
import {
  Text,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";

import { cn } from "@/lib/utils";
import { usePreferences } from "@/providers/PreferencesProvider";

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
      style,
      containerClassName,
      editable = true,
      accessibilityLabel,
      placeholderTextColor,
      ...props
    },
    ref,
  ) => {
    const { theme } = usePreferences();

    return (
      <View className={cn("gap-y-1.5", containerClassName)}>
        {label ? (
          <Text
            className="text-sm font-medium"
            style={{ color: theme.foreground }}
          >
            {label}
          </Text>
        ) : null}

        <View
          className={cn(
            "min-h-12 flex-row items-center gap-x-2 rounded-2xl border px-3.5",
            !editable && "opacity-60",
          )}
          style={{
            backgroundColor: theme.background,
            borderColor: error ? theme.error : theme.border,
          }}
        >
          {leftAdornment ? <View>{leftAdornment}</View> : null}

          <TextInput
            ref={ref}
            editable={editable}
            accessibilityLabel={accessibilityLabel ?? label ?? props.placeholder}
            placeholderTextColor={placeholderTextColor ?? theme.mutedForeground}
            className={cn("flex-1 py-2.5 text-base", className)}
            style={[{ color: theme.foreground }, style]}
            {...props}
          />

          {rightAdornment ? <View>{rightAdornment}</View> : null}
        </View>

        {error ? (
          <Text
            accessibilityLiveRegion="polite"
            className="text-xs font-medium"
            style={{ color: theme.error }}
          >
            {error}
          </Text>
        ) : helperText ? (
          <Text className="text-xs" style={{ color: theme.mutedForeground }}>
            {helperText}
          </Text>
        ) : null}
      </View>
    );
  },
);
Input.displayName = "Input";
