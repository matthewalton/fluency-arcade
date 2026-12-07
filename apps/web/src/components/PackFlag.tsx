import { FLAG_GRID, flagPath } from "@fluency-arcade/core/packs/flag";
import type { PackShell } from "@fluency-arcade/core/packs/types";

/**
 * A pack's pixel flag as crisp SVG, stretched to its box (the language
 * step's tiles, Arena's player cards and rival strip). Decorative unless
 * given a `label`.
 */
export function PackFlag({
  pack,
  className,
  label,
}: {
  pack: PackShell;
  className?: string;
  label?: string;
}) {
  return (
    <svg
      viewBox={`0 0 ${FLAG_GRID.width} ${FLAG_GRID.height}`}
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
      className={className}
      {...(label
        ? { role: "img", "aria-label": label }
        : { "aria-hidden": true })}
    >
      {pack.meta.flag.map(({ fill, rects }, i) => (
        // Index key: the list is fixed while shown, drawn in order (a later colour paints over an earlier one).
        <path key={i} fill={fill} d={flagPath(rects)} />
      ))}
    </svg>
  );
}
