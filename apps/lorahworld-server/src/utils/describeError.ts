/** The message of a thrown value, for log lines ("Error handling x: ..."). */
export default function describeError(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}
