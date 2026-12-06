/**
 * Starts Listening's first saying on the next task and returns the cleanup.
 * React Strict Mode mounts a round, throws that mount away and mounts it
 * again in one task; waiting a task means the throwaway mount's cleanup runs
 * before it reaches the browser's speech, so the word is said once. The
 * cleanup stops the word only if it was said.
 */
export function startFirstSaying(speech: {
  say: () => void;
  stop: () => void;
}): () => void {
  let said = false;
  const timer = setTimeout(() => {
    said = true;
    speech.say();
  }, 0);

  return () => {
    clearTimeout(timer);

    if (said) {
      speech.stop();
    }
  };
}
