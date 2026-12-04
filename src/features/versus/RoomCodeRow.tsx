"use client";

import { useState, useSyncExternalStore } from "react";

import { GAME_NAME } from "@/config/game";
import { PHONE_QUERY } from "@/config/layout";
import { fill } from "@/i18n/fill";
import { useStrings } from "@/i18n/StringsProvider";

import { Button } from "../../components/ui/Button";

import v from "./versus.module.css";

const noSubscribe = () => () => {};
/** A phone shares through its share sheet where it has one; elsewhere the link is copied. */
const canShare = () =>
  window.matchMedia(PHONE_QUERY).matches &&
  typeof navigator.share === "function";

/** The room code in four tiles and the button that copies (or, on a phone, shares) its link. */
export function RoomCodeRow({ code }: { code: string }) {
  const strings = useStrings();

  const share = useSyncExternalStore(noSubscribe, canShare, () => false);
  const [copied, setCopied] = useState(false);

  const send = async () => {
    const url = `${window.location.origin}/versus/${code}`;

    if (share) {
      try {
        await navigator.share({
          title: fill(strings.versus.shareTitle, { game: GAME_NAME }),
          url,
        });

        return;
      } catch {
        // Dismissed or refused: copy instead.
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1_500);
    } catch {
      // No clipboard: the code is on screen to read out.
    }
  };

  return (
    <div className={v.codeRow}>
      <span className={v.codeHeading}>{strings.versus.codeHeading}</span>
      <span
        className={v.codeTiles}
        role="img"
        aria-label={fill(strings.versus.codeAria, {
          letters: Array.from(code).join(" "),
        })}
      >
        {Array.from(code).map((c, i) => (
          <span key={i} className={v.codeTile} aria-hidden="true">
            {c}
          </span>
        ))}
      </span>
      <Button
        variant="primary"
        className={`${v.linkButton} ${copied ? v.linkButtonDone : ""}`}
        onClick={() => void send()}
        aria-live="polite"
      >
        {copied
          ? strings.versus.copied
          : share
            ? strings.versus.shareLink
            : strings.versus.copyLink}
      </Button>
    </div>
  );
}
