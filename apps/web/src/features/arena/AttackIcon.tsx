import type { AttackKind } from "./arenaAttacks";

/** Each attack's pixel icon on an 8x8 grid (board ArAQueueDesk): Rush's double chevron, Spike's peak. */
const PATHS: Record<AttackKind, string> = {
  rush: "M0 0h2v2h-2zM2 2h2v4h-2zM0 6h2v2h-2zM4 0h2v2h-2zM6 2h2v4h-2zM4 6h2v2h-2z",
  spike: "M3 0h2v2h-2zM2 2h4v2h-4zM1 4h6v2h-6zM0 6h8v2h-8z",
};

/** An attack's icon, decorative: the attack is always named in text or a label beside it. */
export function AttackIcon({
  kind,
  className,
}: {
  kind: AttackKind;
  className?: string;
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 8 8"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path fill="currentColor" d={PATHS[kind]} />
    </svg>
  );
}

/** The charge meter's bolt, decorative. */
export function ChargeBolt({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 8 8"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        d="M4 0h2v1h-2zM3 1h2v1h-2zM2 2h2v1h-2zM1 3h5v1h-5zM3 4h2v1h-2zM2 5h2v1h-2zM1 6h2v1h-2zM1 7h1v1h-1z"
      />
    </svg>
  );
}
