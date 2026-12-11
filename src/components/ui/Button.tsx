import * as React from "react";

import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";
import { ActivityIndicator, Pressable, PressableProps } from "react-native";

const ButtonVariants = cva(
  "flex-row items-center justify-center gap-x-2 rounded-full",
  {
    variants: {
      variant: {
        default: "bg-primary",
        outline: "bg-background border border-border",
        secondary: "bg-foreground",
      },
      size: {
        default: "h-12 px-4",
        icon: "size-12",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends PressableProps, VariantProps<typeof ButtonVariants> {
  loading?: boolean;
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
      loading = false,
      disabled,
      children,
      android_ripple,
      ...props
    },
    ref,
  ) => {
    const isDisabled = disabled || loading;

    return (
      <Pressable
        ref={ref}
        className={cn(
          ButtonVariants({ variant, size, className }),
          isDisabled && "opacity-50",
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
          <ActivityIndicator
            className={cn({
              "text-background":
                variant === "default" || variant === "secondary",
              "text-primary": variant === "outline",
            })}
            size="small"
          />
        ) : (
          children
        )}
      </Pressable>
    );
  },
);
Button.displayName = "Button";

export { Button, ButtonVariants };
