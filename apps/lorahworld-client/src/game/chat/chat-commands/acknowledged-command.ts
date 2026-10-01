// acknowledged-command.ts
//
// Commands that ask the server for something all print its answer the same
// way: the success line, the server's refusal ("Could not …: reason"), or
// the request failing outright (no answer in time, socket gone).

/** How long a command waits for the server's acknowledgement before giving up. */
export const CHAT_COMMAND_ACK_TIMEOUT_MS = 5_000 as const satisfies number;

type TAcknowledgement = { ok: true } | { ok: false; reason: string };

export interface IAcknowledgementReport<TResponse extends TAcknowledgement> {
  /** Prefix for a refusal: "Could not set the time" → "…: <reason>". */
  refused: string;
  /** Prefix for a failed request: "Setting the time failed" → "…: <error>". */
  failed: string;
  /** The line (or lines, in order) printed for an accepted command. */
  accepted: (
    response: Extract<TResponse, { ok: true }>,
  ) => string | readonly string[];
}

/** Print the outcome of an acknowledged request once it settles. */
export function reportAcknowledgement<TResponse extends TAcknowledgement>(
  request: Promise<TResponse>,
  addSystemMessage: (text: string) => void,
  report: IAcknowledgementReport<TResponse>,
): void {
  request
    .then((response: TResponse): void => {
      if (!response.ok) {
        addSystemMessage(`${report.refused}: ${response.reason}`);
        return;
      }
      const accepted: string | readonly string[] = report.accepted(
        response as Extract<TResponse, { ok: true }>,
      );
      for (const line of typeof accepted === "string" ? [accepted] : accepted) {
        addSystemMessage(line);
      }
    })
    .catch((e: unknown): void => {
      addSystemMessage(
        `${report.failed}: ${e instanceof Error ? e.message : String(e)}`,
      );
    });
}

/**
 * The trailing sentence a persisted per-world setting (/mobs, /ondeath)
 * adds for worlds that were written but had no running worker.
 */
export function describeWorldsNotLoaded(
  worlds: readonly string[],
  live_worlds: readonly string[],
): string {
  const notLoaded: string[] = worlds.filter((id) => !live_worlds.includes(id));
  if (notLoaded.length === 0) {
    return "";
  }
  return ` ${notLoaded.join(", ")} ${notLoaded.length === 1 ? "is" : "are"} not loaded and will start that way.`;
}
