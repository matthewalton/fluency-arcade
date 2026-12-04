"use client";

import { useEffect } from "react";

import { DEFAULT_INTERFACE_LANG, type InterfaceLang } from "./interfaceLang";

/**
 * Sets `<html lang>` to the interface language while a pack's screen is
 * shown. The root layout is in the static shell, which can't read the
 * chosen pack, so it says the default language.
 */
export function HtmlLang({ lang }: { lang: InterfaceLang }) {
  useEffect(() => {
    const html = document.documentElement;

    html.lang = lang;

    return () => {
      html.lang = DEFAULT_INTERFACE_LANG;
    };
  }, [lang]);

  return null;
}
