import { getLocale } from "next-intl/server";
import type { ReactNode } from "react";

import { readChosenPack } from "@/features/language/server/chosenPack";
import { getPackShell } from "@/packs";

import { DEFAULT_INTERFACE_LANG } from "./interfaceLang";
import { InterfaceTextIn } from "./InterfaceTextIn";

/**
 * Inside a page's Suspense hole: the interface in the chosen pack's base
 * language (ADR 0001). In the default language the root layout's
 * `ShellInterfaceText` already has its messages, so nothing is sent twice.
 */
export async function PackInterfaceText({ children }: { children: ReactNode }) {
  const locale = await getLocale();

  const packId = await readChosenPack();

  if (locale === DEFAULT_INTERFACE_LANG || packId == null) {
    return children;
  }

  return (
    <InterfaceTextIn lang={locale} pack={getPackShell(packId)}>
      {children}
    </InterfaceTextIn>
  );
}
