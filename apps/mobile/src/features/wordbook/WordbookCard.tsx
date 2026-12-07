import { useRouter } from "expo-router";
import { useTranslations } from "use-intl";

import { HubCard } from "@/features/hub/HubCard";
import { colors } from "@/theme/theme";

import { BookArt } from "./BookArt";

/**
 * The hub's WORDBOOK card, the last one: it opens the account's Wordbook.
 * A guest keeps no word history (ADR 0008), so a guest's card is muted and
 * opens nothing, as the web's locked cards are.
 */
export function WordbookCard({ signedIn }: { signedIn: boolean }) {
  const t = useTranslations();
  const router = useRouter();

  if (!signedIn) {
    return (
      <HubCard
        icon={<BookArt px={6} color={colors.muted} />}
        name={t("wordbook.title")}
        line={t("nav.wordbookGuestLine")}
        edge={colors.muted}
        dim
      />
    );
  }

  return (
    <HubCard
      icon={<BookArt px={6} color={colors.player} />}
      name={t("wordbook.title")}
      line={t("nav.wordbookLine")}
      edge={colors.player}
      onPress={() => router.push("/wordbook")}
    />
  );
}
