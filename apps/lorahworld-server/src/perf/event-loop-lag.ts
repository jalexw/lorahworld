// event-loop-lag.ts
//
// Samples how late a repeating timer fires: whatever kept the thread busy
// past the timer's due time (a long socket handler, a big payload's JSON
// encoding, a GC pause) delayed every socket event queued behind it by as
// much.

export interface IEventLoopLagSamplerOpts {
  interval_ms: number;
  now: () => number;
  onSample: (lag_ms: number) => void;
}

/** Starts sampling; returns a function that stops it. */
export function startEventLoopLagSampler({
  interval_ms,
  now,
  onSample,
}: IEventLoopLagSamplerOpts): () => void {
  let expected: number = now() + interval_ms;
  const timer = setInterval((): void => {
    const actual: number = now();
    onSample(Math.max(0, actual - expected));
    expected = actual + interval_ms;
  }, interval_ms);
  // Never keep the process alive just to measure it
  (timer as { unref?: () => void }).unref?.();
  return (): void => clearInterval(timer);
}
