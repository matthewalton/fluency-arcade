"use client";

import { createContext, type ReactNode, use, useEffect } from "react";

import type { Strings } from "./en";
import { DEFAULT_INTERFACE_LANG, type InterfaceLang } from "./interfaceLang";
import { stringsFor } from "./interfaceText";

/**
 * The interface language a page's Suspense hole read on the server, for every
 * screen under it. Outside a provider (a page's fallback, error pages) the
 * interface is the default, English.
 */
const InterfaceLangContext = createContext<InterfaceLang>(
  DEFAULT_INTERFACE_LANG,
);

/** Sets the interface language for `children`, and `<html lang>` to it while shown. */
export function StringsProvider({
  lang,
  children,
}: {
  lang: InterfaceLang;
  children: ReactNode;
}) {
  useEffect(() => {
    // The root layout is static, so it says the default; a pack's page says its own.
    const html = document.documentElement;

    html.lang = lang;

    return () => {
      html.lang = DEFAULT_INTERFACE_LANG;
    };
  }, [lang]);

  return <InterfaceLangContext value={lang}>{children}</InterfaceLangContext>;
}

/** The interface language: the chosen pack's base language, or the default outside a pack. */
export const useInterfaceLang = (): InterfaceLang => use(InterfaceLangContext);

/** The interface text in the interface language. */
export const useStrings = (): Strings => stringsFor(use(InterfaceLangContext));
