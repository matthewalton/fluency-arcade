"use client";

import { useLayoutEffect } from "react";

import { HOME_HUB_ATTR } from "@/config/game";
import { useEntry } from "@/lib/packChoice";

import { HubScreen } from "./Hub";
import { LanguageStep } from "./LanguageStep";

/**
 * `/`: the language step until a language is remembered, then the hub. The
 * static page renders the language step, what a first visit and a crawler
 * see; for a remembered visitor it stays hidden (HOME_HUB_ATTR) until the
 * hub replaces it after hydration.
 */
export function HomeScreen() {
  const entry = useEntry();

  // The browser says the language step it is: show it, should the pre-paint guess have hidden it.
  useLayoutEffect(() => {
    if (entry === "language") {
      document.documentElement.removeAttribute(HOME_HUB_ATTR);
    }
  }, [entry]);

  return entry === "hub" ? <HubScreen /> : <LanguageStep />;
}
