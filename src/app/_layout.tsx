import AppTabs from "@/components/AppTabs";
import { DatabaseProvider } from "@/providers/DatabaseProvider";
import "../global.css";

export default function RootLayout() {
  return (
    <DatabaseProvider>
      <AppTabs />
    </DatabaseProvider>
  );
}
