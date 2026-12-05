import { useTranslations } from "next-intl";

import { type InterfaceLang, ownLanguageName } from "@/i18n/interfaceLang";

import { SpeechIcon } from "../../components/icons/SpeechIcon";
import { Button } from "../../components/ui/Button";
import { MenuItem } from "../../components/ui/Menu";

import a from "./account.module.css";

/** The account menu's I SPEAK row: the **player language**, in its own words, opening the dialog that changes it. */
export function PlayerLangRow({
  playerLang,
  onOpen,
}: {
  playerLang: InterfaceLang;
  onOpen: () => void;
}) {
  const t = useTranslations();
  const name = ownLanguageName(playerLang);

  return (
    <MenuItem asChild onSelect={onOpen}>
      <Button
        className={a.menuRow}
        aria-label={t("account.playerLang.rowAria", { lang: name })}
      >
        <SpeechIcon className={a.menuRowIcon} />
        <span className={a.menuRowName}>{t("account.playerLang.title")}</span>
        <span lang={playerLang} className={a.menuRowValue}>
          {name}
        </span>
        <span aria-hidden="true">&gt;</span>
      </Button>
    </MenuItem>
  );
}
