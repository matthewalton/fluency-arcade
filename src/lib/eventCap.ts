/**
 * A gate that lets `max` error reports through and drops the rest, so one
 * broken page can't spend the month's free Sentry quota in an hour. Sentry's
 * browser SDK only backs off when the server already refuses (429), and has
 * no client-side limit of its own.
 */
export function eventCap(max: number): () => boolean {
  let sent = 0;

  return () => {
    sent += 1;

    return sent <= max;
  };
}
