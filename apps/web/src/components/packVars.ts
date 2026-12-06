import { fontStack } from "@fluency-arcade/core/packs/index";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import type { CSSProperties } from "react";

/** CSS variables a page sets from its pack: `--font-words`. Not a client module, so server pages can set them too. */
export function packVars(pack: PackShell): CSSProperties {
  return {
    "--font-words": fontStack(pack.meta.fonts?.system),
  } as CSSProperties;
}
