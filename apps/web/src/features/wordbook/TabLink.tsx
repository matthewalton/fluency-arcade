import type { WordbookTab } from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import Link from "next/link";
import type { ReactNode } from "react";

import { wordbookHref } from "@/features/wordbook/wordbookUrl";

import { Tab } from "../../components/ui/Tabs";
import { useBook } from "./useBook";
import { useTabMemory } from "./useTabMemory";
import type { WordbookNav } from "./useWordbookNav";
import { LinkPending } from "./WordbookLink";

import w from "./wordbook.module.css";

/**
 * One of the tabs, a link to its page 1 as this browser remembers it (the
 * tab on screen links to where it is, so picking it again changes nothing);
 * the router prefetches it like any link. The arrow keys move between the tabs
 * and Enter follows one.
 */
export function TabLink({
  tab,
  nav,
  children,
}: {
  tab: WordbookTab;
  nav: WordbookNav;
  children: ReactNode;
}) {
  const { pack } = useBook();
  const place = useTabMemory(pack.meta.id, tab, nav.tiers);

  return (
    <Tab value={tab} className={w.tab} asChild>
      <Link
        href={wordbookHref(tab === nav.asked.query.tab ? nav.asked : place)}
        scroll={false}
      >
        {children}
        <LinkPending />
      </Link>
    </Tab>
  );
}
