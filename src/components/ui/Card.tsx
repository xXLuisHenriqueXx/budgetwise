import * as React from "react";
import { View, type ViewProps } from "react-native";

import { cn } from "@/lib/utils";

const Card = React.forwardRef<React.ComponentRef<typeof View>, ViewProps>(
  ({ className, ...props }, ref) => {
    return (
      <View
        ref={ref}
        className={cn("relative rounded-4xl bg-card p-6", className)}
        {...props}
      />
    );
  },
);
Card.displayName = "Card";

export { Card };
