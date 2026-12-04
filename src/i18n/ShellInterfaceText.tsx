"use client";

import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";

import type { InterfaceText } from "./en";
import { DEFAULT_INTERFACE_LANG, INTL_TIME_ZONE } from "./interfaceLang";

/**
 * The interface text of the static shell (page fallbacks, error pages, pages
 * outside a pack): the default language's messages, which the root layout
 * reads on the server. A client component because next-intl's server
 * provider would ask the request config for the chosen pack, a cookie read
 * the static shell can't make. A pack's hole puts its own language over it
 * (`PackInterfaceText`).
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
