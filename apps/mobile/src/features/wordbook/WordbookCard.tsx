import { useRouter } from "expo-router";
import { useTranslations } from "use-intl";

import { HubCard } from "@/features/hub/HubCard";
import { colors } from "@/theme/theme";

import { BookArt } from "./BookArt";

/** The hub's WORDBOOK card, the last one: it opens the account's Wordbook. */
export function WordbookCard() {
  const t = useTranslations();
  const router = useRouter();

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
