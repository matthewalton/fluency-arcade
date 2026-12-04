/** Listening's pixel speaker: sound waves while the word is said, one short line when it is quiet. */
export function ListenIcon({
  saying,
  className,
}: {
  saying: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 16 16"
      className={className}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        d="M1 6h3v4h-3zM4 5h1v6h-1zM5 4h1v8h-1zM6 3h1v10h-1zM7 2h1v12h-1z"
      />
      <path
        fill="currentColor"
        d={
          saying
            ? "M9 6h1v4h-1zM11 4h1v1h-1zM12 5h1v6h-1zM11 11h1v1h-1zM13 2h1v1h-1zM14 3h1v10h-1zM13 13h1v1h-1z"
            : "M9 6h1v4h-1z"
        }
      />
    </svg>
  );
}
