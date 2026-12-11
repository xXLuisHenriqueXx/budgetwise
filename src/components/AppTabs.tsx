import { NativeTabs } from "expo-router/unstable-native-tabs";
import { Home } from "iconsax-react-nativejs";
import { useCSSVariable } from "uniwind";

export default function AppTabs() {
  const background = useCSSVariable("--color-background");
  const foreground = useCSSVariable("--color-foreground");
  const primary = useCSSVariable("--color-primary");

  return (
    <NativeTabs
      backgroundColor={String(background)}
      indicatorColor={String(primary)}
      labelStyle={{ selected: { color: String(foreground) } }}
    >
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          src={<Home variant="Bulk" size={24} color={String(foreground)} />}
          renderingMode="template"
        />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
