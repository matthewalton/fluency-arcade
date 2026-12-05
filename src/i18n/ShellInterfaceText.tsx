"use client";

import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";

import type { InterfaceText } from "./en";
import { DEFAULT_INTERFACE_LANG, INTL_TIME_ZONE } from "./interfaceLang";

/**
 * The interface text of the static shell (page fallbacks, error pages, pages
 * outside a pack): the default language's messages, which the root layout
 * reads on the server and passes in.
 */
export function ShellInterfaceText({
  messages,
  children,
}: {
  messages: InterfaceText;
  children: ReactNode;
}) {
  return (
    <NextIntlClientProvider
      locale={DEFAULT_INTERFACE_LANG}
      messages={messages}
      timeZone={INTL_TIME_ZONE}
    >
      {children}
    </NextIntlClientProvider>
  );
}
