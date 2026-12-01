/** The daily streak's pixel flame, in the accent colour. */
export function FlameIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 7 8" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <path fill="currentColor" d="M3 0h1v1h1v2h1v1h1v3h-1v1h-4v-1h-1v-3h1v-1h1v-1h1z" />
      <path fill="var(--ink)" d="M3 4h1v1h1v2h-3v-2h1z" />
    </svg>
  );
}
