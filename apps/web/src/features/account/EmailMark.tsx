/** The pixel envelope of the account page's EMAIL sign-in method. */
export function EmailMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 8 6"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        d="M0 0h8v1h-8zM0 5h8v1h-8zM0 1h1v4h-1zM7 1h1v4h-1zM1 1h1v1h-1zM6 1h1v1h-1zM2 2h1v1h-1zM5 2h1v1h-1zM3 3h2v1h-2z"
      />
    </svg>
  );
}
