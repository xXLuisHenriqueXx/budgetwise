import * as React from "react";
import { View, type ViewProps } from "react-native";

import { cn } from "@/lib/utils";

const Card = React.forwardRef<React.ComponentRef<typeof View>, ViewProps>(
  ({ className, ...props }, ref) => {
    return (
      <View
        ref={ref}
        className={cn(
          "relative rounded-3xl border border-foreground/10 bg-card p-5",
          className,
        )}
        {...props}
      />
    );
  },
);
Card.displayName = "Card";

export { Card };
