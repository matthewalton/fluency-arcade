import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import type { ReactNode } from "react";

import { packVars } from "@/components/packVars";
import type { PackShell } from "@/packs/types";

import { HtmlLang } from "./HtmlLang";
import {
  interfaceDir,
  type InterfaceLang,
  interfaceWordBreak,
  INTL_TIME_ZONE,
} from "./interfaceLang";

/**
 * `children` in an interface language other than the default, inside a
 * page's Suspense hole. next-intl's provider sends the client only that
 * language's messages. The screen sits in a box-less element that names its
 * language, direction and word break from the server's HTML on, so nothing
 * reflows when it hydrates; `HtmlLang` then says it on `<html>` too. Its text
 * is in the pixel font where that has the letters, else in `pack`'s words
 * font, which covers the language's script.
 */
export async function InterfaceTextIn({
  lang,
  pack,
  children,
}: {
  lang: InterfaceLang;
  pack: PackShell;
  children: ReactNode;
}) {
  return (
    <NextIntlClientProvider
      locale={lang}
      messages={await getMessages({ locale: lang })}
      timeZone={INTL_TIME_ZONE}
    >
      <HtmlLang lang={lang} />
      <div
        lang={lang}
        dir={interfaceDir(lang)}
        style={{
          ...packVars(pack),
          display: "contents",
          fontFamily: "var(--font-pixel), var(--font-words), sans-serif",
          wordBreak: interfaceWordBreak(lang),
        }}
      >
        {children}
      </div>
    </NextIntlClientProvider>
  );
}
