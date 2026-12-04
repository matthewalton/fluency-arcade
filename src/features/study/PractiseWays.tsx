"use client";

import Link from "next/link";
import { useRef } from "react";

import { PRACTICE_MIN_MISSED } from "@/config/game";
import { startPractice } from "@/features/study/practiceLink";
import {
  minigameName,
  type PracticeWay,
  wayName,
} from "@/features/study/practiceWays";
import { fill } from "@/i18n/fill";
import { useStrings } from "@/i18n/StringsProvider";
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
  const strings = useStrings();
  const s = strings.studyArea;

  const ready =
    typeof way.count === "number" && way.count >= PRACTICE_MIN_MISSED;
  const note =
    way.count == null
      ? s.nothingKept
      : way.count === "loading"
        ? strings.wordbook.loading
        : ready
          ? fill(s.missed, { n: way.count })
          : fill(s.needs, { n: way.count, min: PRACTICE_MIN_MISSED });
  const name = minigameName(way.minigame, strings);
  const aria = fill(s.practiseAria, {
    way: way.languages
      ? fill(s.minigameWay, { minigame: name, way: wayName(way, strings) })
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
          {s.practise}
        </Link>
      ) : (
        <Button className={ar.practise} aria-label={aria} disabled>
          {s.practise}
        </Button>
      )}
    </li>
  );
}
