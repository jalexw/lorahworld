"use client";

import { useCallback, useEffect, useRef } from "react";

/** Grace past an effect's duration before the fallback timer clears it. */
const FALLBACK_GRACE_MS = 250;

/**
 * Ends a one-shot effect exactly once: the returned `finishIfDone` is
 * called from the effect's frame callback with its progress and finishes it
 * at 1; a timer finishes it anyway shortly after `duration_ms` in case
 * frames stop (a backgrounded tab), so the store never keeps a dead effect.
 */
export default function useEffectLifetime(
  effect_id: string,
  duration_ms: number,
  onFinished: (effect_id: string) => void,
): (progress: number) => void {
  const finishedRef = useRef<boolean>(false);
  const finish = useCallback((): void => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onFinished(effect_id);
  }, [effect_id, onFinished]);

  useEffect(() => {
    const timeout = setTimeout(finish, duration_ms + FALLBACK_GRACE_MS);
    return (): void => clearTimeout(timeout);
  }, [finish, duration_ms]);

  return useCallback(
    (progress: number): void => {
      if (progress >= 1) finish();
    },
    [finish],
  );
}
