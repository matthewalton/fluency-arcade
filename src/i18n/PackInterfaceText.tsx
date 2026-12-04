import { NextIntlClientProvider } from "next-intl";
import { getLocale } from "next-intl/server";
import type { ReactNode } from "react";

import { PackFonts } from "@/components/PackFonts";
import { packVars } from "@/components/packVars";
import { readChosenPack } from "@/features/language/server/chosenPack";
import { getPackShell } from "@/packs";

import { HtmlLang } from "./HtmlLang";
import {
  DEFAULT_INTERFACE_LANG,
  interfaceDir,
  interfaceWordBreak,
} from "./interfaceLang";

/**
 * Inside a page's Suspense hole: the interface in the chosen pack's base
 * language (ADR 0001). next-intl's provider sends the client only that
 * language's messages. In the default language the root layout's
 * `ShellInterfaceText` already has them, so nothing is sent twice. Another
 * language's screen sits in a box-less element that names its language,
 * direction and word break from the server's HTML on, so nothing reflows
 * when it hydrates; `HtmlLang` then says it on `<html>` too. Its text is in
 * the pixel font where that has the letters, else in the pack's words font,
 * which covers the base language's script.
 */
export async function PackInterfaceText({ children }: { children: ReactNode }) {
  const locale = await getLocale();

  const packId = await readChosenPack();

  if (locale === DEFAULT_INTERFACE_LANG || packId == null) {
    return children;
  }

  const pack = getPackShell(packId);

  return (
    <NextIntlClientProvider>
      <HtmlLang lang={locale} />
      <PackFonts pack={pack} />
      <div
        lang={locale}
        dir={interfaceDir(locale)}
        style={{
          ...packVars(pack),
          display: "contents",
          fontFamily: "var(--font-pixel), var(--font-words), sans-serif",
          wordBreak: interfaceWordBreak(locale),
        }}
      >
        {children}
      </div>
    </NextIntlClientProvider>
  );
}
