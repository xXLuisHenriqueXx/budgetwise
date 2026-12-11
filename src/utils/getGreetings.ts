import { Icon, Moon, Sun1, SunFog } from "iconsax-react-nativejs";

interface Greeting {
  text: string;
  icon: Icon;
}

export const getGreetings = (): Greeting => {
  const hours = new Date().getHours();
  if (hours < 12) return { text: "Bom dia", icon: Sun1 };
  if (hours < 18) return { text: "Boa tarde", icon: SunFog };
  return { text: "Boa noite", icon: Moon };
};
