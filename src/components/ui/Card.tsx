import * as React from "react";
import { View, type ViewProps } from "react-native";

import { cn } from "@/lib/utils";
import { usePreferences } from "@/providers/PreferencesProvider";

const Card = React.forwardRef<React.ComponentRef<typeof View>, ViewProps>(
  ({ className, style, ...props }, ref) => {
    const { theme } = usePreferences();

    return (
      <View
        ref={ref}
        className={cn("relative rounded-3xl border p-5", className)}
        style={[
          { backgroundColor: theme.surface, borderColor: theme.border },
          style,
        ]}
        {...props}
      />
    );
  },
);
Card.displayName = "Card";

export { Card };
