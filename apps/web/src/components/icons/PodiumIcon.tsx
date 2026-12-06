/** The pixel podium of the username row and the hub's LEADERBOARD card, its crown in the accent colour. */
export function PodiumIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 9 8"
      className={className}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path fill="currentColor" d="M0 5h3v3h-3zM3 3h3v5h-3zM6 6h3v2h-3z" />
      <path fill="var(--accent)" d="M3 0h1v1h-1zM5 0h1v1h-1zM3 1h3v1h-3z" />
    </svg>
  );
}
