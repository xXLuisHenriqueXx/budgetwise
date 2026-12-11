import * as React from "react";
import {
  ActivityIndicator,
  Pressable,
  Text,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";
import { usePreferences } from "@/providers/PreferencesProvider";
import { RADII } from "@/theme/tokens";

const ButtonVariants = cva(
  "flex-row items-center justify-center gap-x-2",
  {
    variants: {
      variant: {
        default: "",
        outline: "border",
        secondary: "",
        ghost: "",
        destructive: "",
        destructiveSoft: "border",
      },
      size: {
        default: "min-h-12 px-5 py-3",
        sm: "min-h-11 px-4 py-2.5",
        icon: "h-12 w-12",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

const ButtonTextVariants = cva("font-semibold", {
  variants: {
    size: {
      default: "text-base",
      sm: "text-sm",
      icon: "text-base",
    },
  },
  defaultVariants: {
    size: "default",
  },
});

export interface ButtonProps
  extends PressableProps, VariantProps<typeof ButtonVariants> {
  label?: string;
  loading?: boolean;
  children?: React.ReactNode;
}

const Button = React.forwardRef<
  React.ComponentRef<typeof Pressable>,
  ButtonProps
>(
  (
    {
      className,
      style,
      variant = "default",
      size,
      label,
      loading = false,
      disabled,
      children,
      android_ripple,
      accessibilityRole,
      accessibilityLabel,
      accessibilityState,
      ...props
    },
    ref,
  ) => {
    const { theme } = usePreferences();
    const isDisabled = Boolean(disabled || loading);

    const containerColors: ViewStyle =
      variant === "outline"
        ? { backgroundColor: theme.surface, borderColor: theme.border }
        : variant === "secondary"
          ? { backgroundColor: theme.foreground }
          : variant === "ghost"
            ? { backgroundColor: "transparent" }
            : variant === "destructive"
              ? { backgroundColor: theme.error }
              : variant === "destructiveSoft"
                ? { backgroundColor: theme.errorSoft, borderColor: "transparent" }
                : { backgroundColor: theme.primary };

    const textColor =
      variant === "outline" || variant === "ghost"
        ? theme.foreground
        : variant === "secondary"
          ? theme.background
          : variant === "destructive"
            ? theme.errorForeground
            : variant === "destructiveSoft"
              ? theme.error
              : theme.primaryForeground;

    return (
      <Pressable
        ref={ref}
        disabled={isDisabled}
        accessibilityRole={accessibilityRole ?? "button"}
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityState={{
          ...accessibilityState,
          disabled: isDisabled,
          busy: loading,
        }}
        className={cn(
          ButtonVariants({ variant, size }),
          isDisabled && "opacity-50",
          className,
        )}
        style={(state) => {
          const resolvedStyle =
            typeof style === "function" ? style(state) : style;
          return [
            { borderRadius: RADII.control },
            containerColors,
            resolvedStyle,
            state.pressed && {
              opacity: 0.88,
              transform: [{ scale: 0.985 }],
            },
          ] as StyleProp<ViewStyle>;
        }}
        android_ripple={
          android_ripple ?? {
            color: "rgba(127, 127, 127, 0.2)",
            borderless: false,
          }
        }
        {...props}
      >
        {loading ? (
          <ActivityIndicator color={textColor} size="small" />
        ) : label ? (
          <>
            {children}
            <Text
              className={ButtonTextVariants({ size })}
              style={{ color: textColor }}
            >
              {label}
            </Text>
          </>
        ) : (
          children
        )}
      </Pressable>
    );
  },
);
Button.displayName = "Button";

export { Button, ButtonVariants };
