# The words font loads through next/font, declared once in code

Every pack uses one words font, Jua (#324), so it is declared once with `next/font/google` in `src/fonts/words.ts` and self-hosted at build time, with the size-matched fallback `next/font` makes (`adjustFontFallback`), so text doesn't move when it loads. Pages reach it through `--font-words` (`fontStack` in `src/packs`). The letters Jua lacks fall back per glyph to Nunito ExtraBold, self-hosted with `next/font/local` (`src/fonts/fill.ts`), sized to sit with Jua; it holds none of Jua's letters, so it goes first in the stack, ahead of Jua's own fallback. Characters neither font has (kana, kanji, Chinese characters) fall back to the system fonts a pack names in its `meta.json` (`fonts.system`), by name only. Pixelify Sans, the pixel font, also uses `next/font` (`src/fonts/pixel.ts`).

A pack that needs a different words font gets its own `next/font` declaration in `src/fonts/words.ts`; fonts are never loaded at runtime.

History: until #450 pack fonts were declared in each pack's `meta.json` and loaded from a Google Fonts stylesheet at runtime, with hand-made size-adjusted local fallbacks, because `next/font` needs a static import per font and that would have put pack-specific font names in code (ADR 0001). That reason went away once every pack shared Jua.
