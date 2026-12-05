import type { CSSProperties } from "react";

import { fontStack } from "@/packs";
import type { PackShell } from "@/packs/types";

/** CSS variables a page sets from its pack: `--font-words`. Not a client module, so server pages can set them too. */
export function packVars(pack: PackShell): CSSProperties {
  return {
    "--font-words": fontStack(pack.meta.fonts?.system),
  } as CSSProperties;
}
