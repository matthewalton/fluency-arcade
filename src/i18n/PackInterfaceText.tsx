import { NextIntlClientProvider } from "next-intl";
import { getLocale } from "next-intl/server";
import type { ReactNode } from "react";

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
 * when it hydrates; `HtmlLang` then says it on `<html>` too.
 */
export async function PackInterfaceText({ children }: { children: ReactNode }) {
  const locale = await getLocale();

  if (locale === DEFAULT_INTERFACE_LANG) {
    return children;
  }

  return (
    <NextIntlClientProvider>
      <HtmlLang lang={locale} />
      <div
        lang={locale}
        dir={interfaceDir(locale)}
        style={{ display: "contents", wordBreak: interfaceWordBreak(locale) }}
      >
        {children}
      </div>
    </NextIntlClientProvider>
  );
}
