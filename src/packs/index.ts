import { withInterfaceText } from "../i18n/interfaceLang.ts";
import enKoFeedback from "./en-ko/feedback.json" with { type: "json" };
import enKoGrammar from "./en-ko/grammar.json" with { type: "json" };
import enKoMatching from "./en-ko/matching.json" with { type: "json" };
import enKoMeta from "./en-ko/meta.json" with { type: "json" };
import esEnFeedback from "./es-en/feedback.json" with { type: "json" };
import esEnGrammar from "./es-en/grammar.json" with { type: "json" };
import esEnMatching from "./es-en/matching.json" with { type: "json" };
import esEnMeta from "./es-en/meta.json" with { type: "json" };
import frEnFeedback from "./fr-en/feedback.json" with { type: "json" };
import frEnGrammar from "./fr-en/grammar.json" with { type: "json" };
import frEnMatching from "./fr-en/matching.json" with { type: "json" };
import frEnMeta from "./fr-en/meta.json" with { type: "json" };
import jaEnFeedback from "./ja-en/feedback.json" with { type: "json" };
import jaEnGrammar from "./ja-en/grammar.json" with { type: "json" };
import jaEnMatching from "./ja-en/matching.json" with { type: "json" };
import jaEnMeta from "./ja-en/meta.json" with { type: "json" };
import koEnFeedback from "./ko-en/feedback.json" with { type: "json" };
import koEnGrammar from "./ko-en/grammar.json" with { type: "json" };
import koEnMatching from "./ko-en/matching.json" with { type: "json" };
import koEnMeta from "./ko-en/meta.json" with { type: "json" };
import plEnFeedback from "./pl-en/feedback.json" with { type: "json" };
import plEnGrammar from "./pl-en/grammar.json" with { type: "json" };
import plEnMatching from "./pl-en/matching.json" with { type: "json" };
import plEnMeta from "./pl-en/meta.json" with { type: "json" };
import type {
  GapPrompt,
  GrammarItem,
  Item,
  LanguagePack,
  MatchingSettings,
  PackContent,
  PackMeta,
  PackShell,
  WordItem,
} from "./types";
import zhEnFeedback from "./zh-en/feedback.json" with { type: "json" };
import zhEnGrammar from "./zh-en/grammar.json" with { type: "json" };
import zhEnMatching from "./zh-en/matching.json" with { type: "json" };
import zhEnMeta from "./zh-en/meta.json" with { type: "json" };

/**
 * Pack registry: game code reads pack content only through here. To add a
 * language: create a folder with the same six JSON files and add one entry
 * here. Nothing else in the game needs to change. The JSON is cast, not
 * parsed: `pnpm check:packs` validates it against `./schema.ts` instead, so
 * zod stays out of the browser.
 *
 * Each entry has the pack's shell (small, always bundled) and a loader for its
 * words and gaps (the bulk, a separate chunk fetched only for a pack in use).
 */
type PackEntry = { shell: PackShell; loadContent: () => Promise<PackContent> };

const PACKS: Record<string, PackEntry> = {
  "ko-en": {
    shell: {
      meta: koEnMeta as PackMeta,
      grammar: koEnGrammar as GrammarItem[],
      feedback: koEnFeedback,
      matching: koEnMatching as MatchingSettings,
    },
    loadContent: async () => ({
      words: (await import("./ko-en/words.json", { with: { type: "json" } }))
        .default as WordItem[],
      gaps: (await import("./ko-en/gaps.json", { with: { type: "json" } }))
        .default as GapPrompt[],
    }),
  },
  "es-en": {
    shell: {
      meta: esEnMeta as PackMeta,
      grammar: esEnGrammar as GrammarItem[],
      feedback: esEnFeedback,
      matching: esEnMatching as MatchingSettings,
    },
    loadContent: async () => ({
      words: (await import("./es-en/words.json", { with: { type: "json" } }))
        .default as WordItem[],
      gaps: (await import("./es-en/gaps.json", { with: { type: "json" } }))
        .default as GapPrompt[],
    }),
  },
  "fr-en": {
    shell: {
      meta: frEnMeta as PackMeta,
      grammar: frEnGrammar as GrammarItem[],
      feedback: frEnFeedback,
      matching: frEnMatching as MatchingSettings,
    },
    loadContent: async () => ({
      words: (await import("./fr-en/words.json", { with: { type: "json" } }))
        .default as WordItem[],
      gaps: (await import("./fr-en/gaps.json", { with: { type: "json" } }))
        .default as GapPrompt[],
    }),
  },
  "pl-en": {
    shell: {
      meta: plEnMeta as PackMeta,
      grammar: plEnGrammar as GrammarItem[],
      feedback: plEnFeedback,
      matching: plEnMatching as MatchingSettings,
    },
    loadContent: async () => ({
      words: (await import("./pl-en/words.json", { with: { type: "json" } }))
        .default as WordItem[],
      gaps: (await import("./pl-en/gaps.json", { with: { type: "json" } }))
        .default as GapPrompt[],
    }),
  },
  "ja-en": {
    shell: {
      meta: jaEnMeta as PackMeta,
      grammar: jaEnGrammar as GrammarItem[],
      feedback: jaEnFeedback,
      matching: jaEnMatching as MatchingSettings,
    },
    loadContent: async () => ({
      words: (await import("./ja-en/words.json", { with: { type: "json" } }))
        .default as WordItem[],
      gaps: (await import("./ja-en/gaps.json", { with: { type: "json" } }))
        .default as GapPrompt[],
    }),
  },
  "zh-en": {
    shell: {
      meta: zhEnMeta as PackMeta,
      grammar: zhEnGrammar as GrammarItem[],
      feedback: zhEnFeedback,
      matching: zhEnMatching as MatchingSettings,
    },
    loadContent: async () => ({
      words: (await import("./zh-en/words.json", { with: { type: "json" } }))
        .default as WordItem[],
      gaps: (await import("./zh-en/gaps.json", { with: { type: "json" } }))
        .default as GapPrompt[],
    }),
  },
  "en-ko": {
    shell: {
      meta: enKoMeta as PackMeta,
      grammar: enKoGrammar,
      feedback: enKoFeedback,
      matching: enKoMatching as MatchingSettings,
    },
    loadContent: async () => ({
      words: (await import("./en-ko/words.json", { with: { type: "json" } }))
        .default as WordItem[],
      gaps: (await import("./en-ko/gaps.json", { with: { type: "json" } }))
        .default as GapPrompt[],
    }),
  },
};

/** The packs players can choose: a pack whose base language has no interface text yet stays hidden. */
export function listPacks(): PackMeta[] {
  return withInterfaceText(Object.values(PACKS).map((p) => p.shell.meta));
}

/** Whether a value sent to the server names a language pack. */
export const isPackId = (id: unknown): id is string =>
  typeof id === "string" && Object.hasOwn(PACKS, id);

function packEntry(id: string): PackEntry {
  const entry = Object.hasOwn(PACKS, id) ? PACKS[id] : undefined;

  if (!entry) {
    throw new Error(`Unknown language pack: ${id}`);
  }

  return entry;
}

/** The pack's shell, there at once. Throws for an unknown id. */
export function getPackShell(id: string): PackShell {
  return packEntry(id).shell;
}

/*
 * Hand-rolled on purpose: `import()` already fetches each JSON file once, but
 * screens need a pack that has arrived synchronously (`loadedPack`, read
 * through `useSyncExternalStore`, which takes this subscribe), and a failed
 * fetch must be tried again, which not every browser does for `import()`.
 */
const loading = new Map<string, Promise<LanguagePack>>();
const loaded = new Map<string, LanguagePack>();
const loadedListeners = new Set<() => void>();

/** The whole pack, words and gaps included. Fetched once per id; every caller shares the result. */
export function loadPack(id: string): Promise<LanguagePack> {
  let pending = loading.get(id);

  if (!pending) {
    const entry = packEntry(id);
    const { shell } = entry;

    pending = (async () => {
      try {
        const pack: LanguagePack = { ...shell, ...(await entry.loadContent()) };

        loaded.set(id, pack);

        for (const l of loadedListeners) {
          l();
        }

        return pack;
      } catch (error) {
        // A failed fetch (offline) is dropped so the next ask tries again.
        loading.delete(id);
        throw error;
      }
    })();
    loading.set(id, pending);
  }

  return pending;
}

/** The whole pack if its words and gaps have already arrived. */
export const loadedPack = (id: string): LanguagePack | null =>
  loaded.get(id) ?? null;

/** Calls `onChange` whenever a pack's words and gaps arrive. Returns the unsubscribe. */
export function onPackLoaded(onChange: () => void): () => void {
  loadedListeners.add(onChange);

  return () => void loadedListeners.delete(onChange);
}

/*
 * The lookups below are worked out once per pack object: pack content never
 * changes while the page is open and draws read them every round. React's
 * `cache()` lasts one server request and `useMemo` one component, and these
 * run in both, outside components; the WeakMap lets an unused pack go.
 */
const askable = new WeakMap<
  LanguagePack,
  { words: WordItem[]; gaps: GapPrompt[] }
>();

/** Entries a minigame may ask: retired items, and prompts testing them, are left out. */
function askableEntries(pack: LanguagePack) {
  let cached = askable.get(pack);

  if (!cached) {
    const retiredItems = new Set(
      [...pack.words, ...pack.grammar]
        .filter((i) => i.retired)
        .map((i) => i.id),
    );

    cached = {
      words: pack.words.filter((w) => !w.retired),
      gaps: pack.gaps.filter((g) => !g.retired && !retiredItems.has(g.tests)),
    };
    askable.set(pack, cached);
  }

  return cached;
}

const itemsById = new WeakMap<LanguagePack, Map<string, Item>>();

/** Any item in the pack by id, retired ones included (word history outlives content, ADR 0007). */
export function findItem(pack: LanguagePack, itemId: string): Item | undefined {
  let byId = itemsById.get(pack);

  if (!byId) {
    byId = new Map<string, Item>(
      [...pack.words, ...pack.grammar].map((i) => [i.id, i]),
    );
    itemsById.set(pack, byId);
  }

  return byId.get(itemId);
}

export const askableWords = (pack: LanguagePack): WordItem[] =>
  askableEntries(pack).words;

/** Askable words whose tier is at most `maxTier`. */
export const wordsUpToTier = (
  pack: LanguagePack,
  maxTier: number,
): WordItem[] => askableWords(pack).filter((w) => w.tier <= maxTier);

const tiers = new WeakMap<LanguagePack, Map<string, number>>();

/** An item's tier, word or grammar point (ADR 0009). */
export function itemTier(pack: LanguagePack, itemId: string): number {
  let byId = tiers.get(pack);

  if (!byId) {
    byId = new Map([...pack.words, ...pack.grammar].map((i) => [i.id, i.tier]));
    tiers.set(pack, byId);
  }

  const tier = byId.get(itemId);

  if (tier === undefined) {
    throw new Error(`Unknown item: ${itemId}`);
  }

  return tier;
}

export const askableGaps = (pack: LanguagePack): GapPrompt[] =>
  askableEntries(pack).gaps;

/** Askable gaps whose tested item's tier is at most `maxTier`. */
export const gapsUpToTier = (
  pack: LanguagePack,
  maxTier: number,
): GapPrompt[] =>
  askableGaps(pack).filter((g) => itemTier(pack, g.tests) <= maxTier);

/** Google Fonts stylesheet URL for the pack's font, or null if it is local. */
export function packFontsHref(pack: PackShell): string | null {
  const family = pack.meta.fonts.words.google;

  if (!family) {
    return null;
  }

  const query = `family=${encodeURIComponent(family).replace(/%20/g, "+")}`;

  return `https://fonts.googleapis.com/css2?${query}&display=swap`;
}

type FontSpec = PackMeta["fonts"]["words"];

const fallbackFamily = (spec: FontSpec) => `${spec.family} Fallback`;

/**
 * The font's CSS stack: the font, then the fill font that draws the letters
 * it lacks (`--font-fill`, self-hosted in `src/fonts/fill.ts`, ADR 0003), then
 * its resized local fallbacks if it has any, then the generic fallback.
 */
export function fontStack(spec: FontSpec): string {
  const faces = spec.fallbackFaces ? `"${fallbackFamily(spec)}", ` : "";

  return `"${spec.family}", var(--font-fill), ${faces}${spec.fallback}`;
}

/** The `@font-face` rules for the font's resized local fallbacks, or null if it has none. */
export function fallbackFaceCss(spec: FontSpec): string | null {
  if (!spec.fallbackFaces) {
    return null;
  }

  return spec.fallbackFaces
    .map((face) => {
      const src = face.local.map((name) => `local("${name}")`).join(",");
      const range = face.unicodeRange
        ? `unicode-range:${face.unicodeRange};`
        : "";

      return `@font-face{font-family:"${fallbackFamily(spec)}";src:${src};${range}size-adjust:${face.sizeAdjust};ascent-override:${face.ascentOverride};descent-override:${face.descentOverride};line-gap-override:${face.lineGapOverride}}`;
    })
    .join("");
}
