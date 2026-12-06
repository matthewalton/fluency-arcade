import { listPacks } from "@fluency-arcade/core/packs/index";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { learnPath } from "@/features/learn/learnPage";

import l from "./learn.module.css";

/** The learn page's footer: the pack's credits and the other languages. */
export async function LearnFooter({
  packId,
  pack,
}: {
  packId: string;
  pack: PackShell;
}) {
  const t = await getTranslations();

  const others = listPacks().filter((p) => p.id !== packId);
  const credits = pack.meta.credits ?? [];

  return (
    <footer className={l.footer}>
      {credits.length > 0 && (
        <p className={l.credits}>
          {t("creditsLabel")}{" "}
          {credits.map((c, i) => (
            <span key={c.url}>
              {i > 0 && "; "}
              <a href={c.url} target="_blank" rel="noreferrer">
                {c.author}, {c.name}
              </a>{" "}
              ({c.licence})
            </span>
          ))}
        </p>
      )}
      <nav className={l.languages} aria-label={t("learn.otherLanguages")}>
        {others.map((p) => (
          <Link
            key={p.id}
            href={learnPath(p.target.name)}
            lang={p.target.code}
            dir={p.target.dir}
          >
            {p.target.nativeName.toLocaleUpperCase(p.target.code)}
          </Link>
        ))}
      </nav>
    </footer>
  );
}
