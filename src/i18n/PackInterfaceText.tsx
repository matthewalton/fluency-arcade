import { NextIntlClientProvider } from "next-intl";
import { getLocale } from "next-intl/server";
import type { ReactNode } from "react";

import { HtmlLang } from "./HtmlLang";
import { DEFAULT_INTERFACE_LANG } from "./interfaceLang";

/**
 * Inside a page's Suspense hole: the interface in the chosen pack's base
 * language (ADR 0001). next-intl's provider sends the client only that
 * language's messages. In the default language the root layout's
 * `ShellInterfaceText` already has them, so nothing is sent twice.
 */
export async function PackInterfaceText({ children }: { children: ReactNode }) {
  const locale = await getLocale();

  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- English is the only interface language so far; the next one makes this a real check.
  if (locale === DEFAULT_INTERFACE_LANG) {
    return children;
  }

  return (
    <NextIntlClientProvider>
      <HtmlLang lang={locale} />
      {children}
    </NextIntlClientProvider>
  );
}
