/**
 * An in-memory cache of what the server returned, with a background lane for
 * prefetching. Nothing is persisted: a reload starts empty, so nothing stale
 * survives a deploy. Pure (no React), so `node --test` can run it.
 */

/** How many entries one cache keeps before it drops the oldest. */
const MAX_ENTRIES = 200;

/**
 * Prefetches run one at a time, only once no foreground load is in flight and
 * a short quiet moment has passed, so a prefetch never queues ahead of a
 * click the player makes (server actions are sent one at a time).
 */
export type PrefetchLane = {
  /** Foreground loads in flight, across every cache on this lane. */
  busy: number;
  tasks: (() => Promise<unknown>)[];
  running: boolean;
  idleMs: number;
};

export const createLane = (idleMs: number): PrefetchLane => ({ busy: 0, tasks: [], running: false, idleMs });

function pump(lane: PrefetchLane) {
  const task = lane.tasks.shift();
  if (!task || lane.running) {
    if (task) lane.tasks.unshift(task);
    return;
  }
  lane.running = true;
  setTimeout(() => {
    lane.running = false;
    if (lane.busy > 0) {
      lane.tasks.unshift(task);
      pump(lane);
      return;
    }
    lane.running = true;
    task()
      .catch(() => {
        // A failed prefetch is dropped; the click that needs it asks again.
      })
      .finally(() => {
        lane.running = false;
        pump(lane);
      });
  }, lane.idleMs);
}

export type Cache<V> = {
  /** The cached value, or undefined. */
  peek: (key: string) => V | undefined;
  /**
   * The cached value, the load already in flight for the key, or a new load.
   * A null result (the server refused) and a rejection are never kept.
   */
  load: (key: string, fetch: () => Promise<V | null>) => Promise<V | null>;
  /** Fills the key in the background, if it isn't cached or loading. */
  prefetch: (key: string, fetch: () => Promise<V | null>) => void;
  /** Drops every value and forgets every load in flight, so a late result isn't kept. */
  clear: () => void;
};

export function createCache<V>(lane: PrefetchLane): Cache<V> {
  let values = new Map<string, V>();
  let loading = new Map<string, Promise<V | null>>();

  const start = (key: string, fetch: () => Promise<V | null>) => {
    const pending: Promise<V | null> = fetch().then(
      (value) => {
        if (loading.get(key) === pending) {
          loading.delete(key);
          if (value !== null) {
            values.set(key, value);
            if (values.size > MAX_ENTRIES) values.delete(values.keys().next().value as string);
          }
        }
        return value;
      },
      (error: unknown) => {
        if (loading.get(key) === pending) loading.delete(key);
        throw error;
      },
    );
    loading.set(key, pending);
    return pending;
  };

  return {
    peek: (key) => values.get(key),
    load(key, fetch) {
      const hit = values.get(key);
      if (hit !== undefined) return Promise.resolve(hit);
      const joined = loading.get(key);
      if (joined) return joined;
      lane.busy += 1;
      const pending = start(key, fetch);
      const done = () => {
        lane.busy -= 1;
      };
      pending.then(done, done);
      return pending;
    },
    prefetch(key, fetch) {
      if (values.has(key) || loading.has(key)) return;
      lane.tasks.push(() => (values.has(key) || loading.has(key) ? Promise.resolve(null) : start(key, fetch)));
      pump(lane);
    },
    clear() {
      values = new Map();
      loading = new Map();
    },
  };
}
