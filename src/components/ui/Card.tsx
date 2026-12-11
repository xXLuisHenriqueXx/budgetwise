import * as React from "react";
import { View, type ViewProps } from "react-native";

import { cn } from "@/lib/utils";
import { usePreferences } from "@/providers/PreferencesProvider";
import { LIGHT_CARD_SHADOW, RADII } from "@/theme/tokens";

const Card = React.forwardRef<React.ComponentRef<typeof View>, ViewProps>(
  ({ className, style, ...props }, ref) => {
    const { theme, isDark } = usePreferences();

    return (
      <View
        ref={ref}
        className={cn("relative border p-5", className)}
        style={[
          {
            backgroundColor: theme.surface,
            borderColor: theme.border,
            borderRadius: RADII.card,
          },
          !isDark && LIGHT_CARD_SHADOW,
          style,
        ]}
        {...props}
      />
    );
  },
);
Card.displayName = "Card";

export { Card };
