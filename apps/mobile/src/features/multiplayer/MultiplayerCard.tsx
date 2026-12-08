import { useRouter } from "expo-router";
import { View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelArt } from "@/components/ui/PixelArt";
import { HubCard } from "@/features/hub/HubCard";
import { colors } from "@/theme/theme";

import { SWORD_ROWS } from "./multiplayerArt";

/** The crossed swords, teal over red as on the web's card, or both muted. */
function Swords({ muted }: { muted: boolean }) {
  return (
    <View>
      <PixelArt
        rows={SWORD_ROWS[0]}
        px={6}
        color={muted ? colors.muted : colors.player}
      />
      <View style={{ position: "absolute" }}>
        <PixelArt
          rows={SWORD_ROWS[1]}
          px={6}
          color={muted ? colors.muted : colors.rival}
        />
      </View>
    </View>
  );
}

/**
 * The hub's MULTIPLAYER card: it opens the Multiplayer page. Versus is for
 * accounts only (#519), so a guest's card is muted and opens nothing, as the
 * web's locked card is.
 */
export function MultiplayerCard({ signedIn }: { signedIn: boolean }) {
  const t = useTranslations();
  const router = useRouter();

  if (!signedIn) {
    return (
      <HubCard
        icon={<Swords muted />}
        name={t("nav.multiplayer")}
        line={t("nav.guestLine")}
        edge={colors.muted}
        dim
      />
    );
  }

  return (
    <HubCard
      icon={<Swords muted={false} />}
      name={t("nav.multiplayer")}
      line={t("nav.multiplayerAppLine")}
      edge={colors.player}
      shadow={colors.rival}
      onPress={() => router.push("/multiplayer")}
    />
  );
}
