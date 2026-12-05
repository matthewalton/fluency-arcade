/** The pixel speech bubble of the account menu's I SPEAK row. */
export function SpeechIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 9 8"
      className={className}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        d="M1 0h7v1h-7zM0 1h1v4h-1zM8 1h1v4h-1zM1 5h3v1h-3zM5 5h3v1h-3zM2 6h2v1h-2zM2 7h1v1h-1z"
      />
      <path fill="var(--accent)" d="M2 2h1v1h-1zM4 2h1v1h-1zM6 2h1v1h-1z" />
    </svg>
  );
}
