export interface IChatScrollMetrics {
  /** The message list's full content height. */
  scrollHeight: number;
  /** The list's visible height. */
  clientHeight: number;
  /** Offset of the newest message's top within the list's content. */
  newestMessageTop: number;
}

/**
 * Where to scroll the message list when a message arrives: to the bottom, so
 * the newest line is in view — unless the newest message is taller than the
 * list (the /help table), in which case to that message's top, so it reads
 * from its first row rather than its last.
 */
export function scrollTopRevealingNewestMessage({
  scrollHeight,
  clientHeight,
  newestMessageTop,
}: IChatScrollMetrics): number {
  const bottom: number = Math.max(0, scrollHeight - clientHeight);
  return Math.min(bottom, Math.max(0, newestMessageTop));
}

export default scrollTopRevealingNewestMessage;
