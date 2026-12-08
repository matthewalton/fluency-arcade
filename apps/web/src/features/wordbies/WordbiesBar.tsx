import { useTranslations } from "next-intl";

import { ChevronIcon } from "../../components/icons/ChevronIcon";
import { Button } from "../../components/ui/Button";
import { SoundButton } from "../sound/SoundButton";

import styles from "../duel/game.module.css";

/** The bar above the Wordbies board (round 53, `Wd53Kit`): BACK to the Single player doors page and the sound button. Stik is in the scene, not on the ledge. */
export function WordbiesBar({ onMenu }: { onMenu: () => void }) {
  const t = useTranslations();

  return (
    <div className={styles.modeBar}>
      <Button
        className={styles.modeButton}
        aria-label={t("wordbies.backAria")}
        onClick={onMenu}
      >
        <ChevronIcon className={styles.backChevron} />
        {t("nav.back")}
      </Button>
      <SoundButton className={styles.modeSound} />
    </div>
  );
}
