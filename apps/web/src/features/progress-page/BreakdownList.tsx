"use client";

import { type ReactNode, useState } from "react";

import { Button } from "@/components/ui/Button";

import { chevron } from "../wordbook/WordbookIcons";

import b from "./breakdown.module.css";

/** One row: its line, and its charts once opened; null while loading or never played, when it doesn't open. */
export type ListRow = { id: string; head: ReactNode; charts: ReactNode };

/**
 * The breakdown table's rows (board Pg53DTable): pressing a row opens its
 * charts under it and closes the one open before, as Wordbook rows do, by
 * pointer, touch or keyboard alike. The lines and charts come from the
 * server.
 */
export function BreakdownList({ rows }: { rows: readonly ListRow[] }) {
  const [open, setOpen] = useState<string | null>(null);

  return (
    <ol className={b.rows}>
      {rows.map(({ id, head, charts }) => {
        const isOpen = open === id && charts !== null;
        const chartsId = `breakdown-${id}`;

        return (
          <li key={id} className={b.row}>
            {charts === null ? (
              <div className={b.head}>{head}</div>
            ) : (
              <Button
                className={isOpen ? `${b.head} ${b.headOpen}` : b.head}
                aria-expanded={isOpen}
                aria-controls={chartsId}
                onClick={() => {
                  setOpen(isOpen ? null : id);
                }}
              >
                {head}
                {chevron}
              </Button>
            )}
            {isOpen && <div id={chartsId}>{charts}</div>}
          </li>
        );
      })}
    </ol>
  );
}
