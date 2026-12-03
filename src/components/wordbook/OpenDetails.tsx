import { type ComponentProps, Suspense, use } from "react";

import type { WordbookDetail } from "@/server/data/wordbookDetail";

import { Details } from "./Details";

type Props = Omit<ComponentProps<typeof Details>, "detail"> & {
  /** The details streaming in from the page whose URL opened the row; null until that page loads. */
  detail: Promise<WordbookDetail | null> | null;
};

/** An opened row's stats, holding their place until its round-log details arrive. */
export function OpenDetails({ detail, ...props }: Props) {
  const waiting = <Details {...props} detail={undefined} />;

  return detail ? (
    <Suspense fallback={waiting}>
      <Streamed {...props} detail={detail} />
    </Suspense>
  ) : (
    waiting
  );
}

function Streamed({
  detail,
  ...props
}: Omit<Props, "detail"> & { detail: Promise<WordbookDetail | null> }) {
  return <Details {...props} detail={use(detail) ?? "failed"} />;
}
