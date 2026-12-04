"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useRef } from "react";

import { PRACTICE_MIN_MISSED } from "@/config/game";
import { startPractice } from "@/features/study/practiceLink";
import {
  minigameName,
  type PracticeWay,
  wayName,
} from "@/features/study/practiceWays";
import { useArrowFocus } from "@/lib/useArrowFocus";

import { DirectionLabel } from "../../components/DirectionLabel";
import { Button } from "../../components/ui/Button";

import ar from "../../components/area.module.css";

/** The Study area's Practise ways, one under another; ↑ ↓ move along their PRACTISE links. */
export function PractiseWays({ ways }: { ways: readonly PracticeWay[] }) {
  const ref = useRef<HTMLUListElement>(null);

  useArrowFocus(ref);

  return (
    <ul ref={ref} className={ar.ways}>
      {ways.map((way) => (
        <Way key={way.kind} way={way} />
      ))}
    </ul>
  );
}

/** One way to practise: its name, how many missed items it has, and PRACTISE once it has enough. */
function Way({ way }: { way: PracticeWay }) {
  const t = useTranslations();

  const ready =
    typeof way.count === "number" && way.count >= PRACTICE_MIN_MISSED;
  const note =
    way.count == null
      ? t("studyArea.nothingKept")
      : way.count === "loading"
        ? t("wordbook.loading")
        : ready
          ? t("studyArea.missed", { n: way.count })
          : t("studyArea.needs", { n: way.count, min: PRACTICE_MIN_MISSED });
  const name = minigameName(way.minigame, t);
  const aria = t("studyArea.practiseAria", {
    way: way.languages
      ? t("studyArea.minigameWay", { minigame: name, way: wayName(way, t) })
      : name,
  });

  return (
    <li className={ar.way}>
      <span className={ar.wayText}>
        <span className={ar.wayName}>
          {name.toUpperCase()}
          {way.languages && (
            <span className={ar.chipDark}>
              <DirectionLabel from={way.languages[0]} to={way.languages[1]} />
            </span>
          )}
        </span>
        <span className={ar.wayNote}>{note}</span>
      </span>
      {ready ? (
        <Link
          href="/play"
          onNavigate={() => startPractice(way.kind)}
          className={ar.practise}
          aria-label={aria}
        >
          {t("studyArea.practise")}
        </Link>
      ) : (
        <Button className={ar.practise} aria-label={aria} disabled>
          {t("studyArea.practise")}
        </Button>
      )}
    </li>
  );
}
