import { FLAG_GRID, flagPath } from "@/packs/flag";
import type { PackMeta } from "@/packs/types";

/**
 * A pack's pixel flag from its `meta.json`, crisp on the flag's grid and
 * stretched to the box `className` gives it: the language step's tiles and
 * the account menu's LANGUAGE row. Decorative; the label around it names the
 * language.
 */
export function PackFlag({
  flag,
  className,
}: {
  flag: PackMeta["flag"];
  className?: string;
}) {
  return (
    <svg
      viewBox={`0 0 ${String(FLAG_GRID.width)} ${String(FLAG_GRID.height)}`}
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      {flag.map(({ fill, rects }, i) => (
        // Index key: the list is fixed while shown, drawn in order (a later colour paints over an earlier one).
        <path key={i} fill={fill} d={flagPath(rects)} />
      ))}
    </svg>
  );
}
