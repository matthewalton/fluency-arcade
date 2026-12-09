import { useRouter } from "expo-router";
import { View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelArt } from "@/components/ui/PixelArt";
import { HubCard } from "@/features/hub/HubCard";
import { colors } from "@/theme/theme";

import { SWORD_ROWS } from "./multiplayerArt";

/** The crossed swords, teal over red as on the web's card. */
function Swords() {
  return (
    <View>
      <PixelArt rows={SWORD_ROWS[0]} px={6} color={colors.player} />
      <View style={{ position: "absolute" }}>
        <PixelArt rows={SWORD_ROWS[1]} px={6} color={colors.rival} />
      </View>
    </View>
  );
}

/** The hub's MULTIPLAYER card: it opens the Multiplayer page. */
export function MultiplayerCard() {
  const t = useTranslations();
  const router = useRouter();

  return (
    <HubCard
      icon={<Swords />}
      name={t("nav.multiplayer")}
      line={t("nav.multiplayerAppLine")}
      edge={colors.player}
      shadow={colors.rival}
      onPress={() => router.push("/multiplayer")}
    />
  );
}
