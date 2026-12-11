import * as React from "react";
import {
  ActivityIndicator,
  Pressable,
  Text,
  type PressableProps,
} from "react-native";

import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";
import { COLORS } from "@/theme/tokens";

const ButtonVariants = cva(
  "flex-row items-center justify-center gap-x-2 rounded-2xl",
  {
    variants: {
      variant: {
        default: "bg-primary",
        outline: "bg-card border border-foreground/15",
        secondary: "bg-foreground",
        ghost: "bg-transparent",
        destructive: "bg-error",
      },
      size: {
        default: "min-h-12 px-5 py-3",
        sm: "min-h-11 px-4 py-2",
        icon: "h-11 w-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

const ButtonTextVariants = cva("text-base font-semibold", {
  variants: {
    variant: {
      default: "text-foreground",
      outline: "text-foreground",
      secondary: "text-background",
      ghost: "text-foreground",
      destructive: "text-background",
    },
    size: {
      default: "text-base",
      sm: "text-sm",
      icon: "text-base",
    },
  },
  defaultVariants: {
    variant: "default",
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
      variant,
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
    const isDisabled = Boolean(disabled || loading);
    const spinnerColor =
      variant === "secondary" || variant === "destructive"
        ? COLORS.background
        : COLORS.foreground;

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
        android_ripple={
          android_ripple ?? {
            color: "rgba(255, 255, 255, 0.15)",
            borderless: false,
          }
        }
        {...props}
      >
        {loading ? (
          <ActivityIndicator color={spinnerColor} size="small" />
        ) : label ? (
          <>
            {children}
            <Text className={ButtonTextVariants({ variant, size })}>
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
