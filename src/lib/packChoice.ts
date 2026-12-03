"use client";

import { useLayoutEffect, useSyncExternalStore } from "react";

import {
  DEFAULT_PACK_ID,
  PACK_PENDING_ATTR,
  PACK_STORAGE_KEY,
} from "@/config/game";
import { getPackShell, listPacks, loadPack } from "@/packs";
import type { PackShell } from "@/packs/types";

import { type Entry, entryFor, linkedPack } from "./entry";

/**
 * The language pack the player picked, remembered in this browser only, not
 * on the account (ADR 0011). Storage can be missing or blocked, so every read
 * and write is guarded and falls back to the default pack.
 */
const STORAGE_KEY = PACK_STORAGE_KEY;

const listeners = new Set<() => void>();
/** The choice made this page load, kept in case storage refuses the write. */
let chosen: string | null = null;

const isPackId = (id: string | null): id is string =>
  id != null && listPacks().some((p) => p.id === id);

function readStored(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function currentPackId(): string {
  const id = chosen ?? readStored();

  return isPackId(id) ? id : DEFAULT_PACK_ID;
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);

  // Another tab picking a language changes this one too.
  const onStorage = (e: StorageEvent) => {
    if (e.key !== STORAGE_KEY) {
      return;
    }

    chosen = null;
    onChange();
  };

  window.addEventListener("storage", onStorage);

  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

function choosePack(id: string) {
  if (!isPackId(id)) {
    return;
  }

  chosen = id;

  try {
    window.localStorage.setItem(STORAGE_KEY, id);
  } catch {
    // Private window or blocked storage: the choice lasts until the page closes.
  }

  for (const l of listeners) {
    l();
  }
}

/**
 * Which screen `/` shows, decided once per page load: a language chosen while
 * on the hub never brings the language step back mid-visit.
 */
let entry: Entry | null = null;

function currentEntry(): Entry {
  entry ??= entryFor(isPackId(readStored()));

  return entry;
}

/** The language step's CONTINUE: switch to the pack and show the hub. */
export function enterHub(id: string) {
  entry = "hub";
  choosePack(id);
}

/** The first screen at `/`; null on the server and during hydration, which can't know it. */
export function useEntry(): Entry | null {
  return useSyncExternalStore(subscribe, currentEntry, () => null);
}

/**
 * The chosen pack. The server snapshot is the default pack, so the static
 * page hydrates without a mismatch and then switches to the stored choice.
 */
export function useChosenPack(): PackShell {
  const id = useSyncExternalStore(
    subscribe,
    currentPackId,
    () => DEFAULT_PACK_ID,
  );

  // Show the page once it shows the chosen pack (see PACK_PENDING_ATTR).
  useLayoutEffect(() => {
    if (id === currentPackId()) {
      document.documentElement.removeAttribute(PACK_PENDING_ATTR);
    }
  }, [id]);

  return getPackShell(id);
}

if (typeof window !== "undefined") {
  // A language page's PLAY links to `/?pack=<id>`: choose that pack and open
  // the hub, so it works when PLAY was clicked before that page hydrated, or
  // opened in a new tab.
  const linked =
    window.location.pathname === "/"
      ? linkedPack(
          window.location.search,
          listPacks().map((p) => p.id),
        )
      : null;

  if (linked) {
    enterHub(linked);
  }

  // Start fetching the chosen language's words and gaps as this script runs, a
  // beat before hydration would ask for them, so a screen that needs them waits less.
  void (async () => {
    try {
      await loadPack(currentPackId());
    } catch {
      // Offline: the screen that needs them asks again.
    }
  })();
}
