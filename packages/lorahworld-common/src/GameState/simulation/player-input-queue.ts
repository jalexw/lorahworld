// player-input-queue.ts
//
// The server's per-player queue of movement inputs. The client emits exactly
// one `ClientControlsInput` per fixed physics step and predicts that step at
// once; the server runs the same fixed steps and consumes one queued input
// per step, in arrival order, so the state it acknowledges with
// `last_input_sequence` is the state the client predicted for that
// sequence. That is what lets reconciliation replay the unacknowledged
// inputs on top of the server's state without the two disagreeing — and
// the reason applying "the latest input received" to a time-driven number
// of steps used to make the controlled character jitter on every broadcast.
//
// The queue is a jitter buffer, not a backlog: a step with nothing queued
// holds the last applied input (the player keeps moving as they were, the
// acknowledgement stays put), and a burst that arrives late is trimmed to
// the buffer's capacity from the front (those steps already ran with the
// held input). Time therefore always flows at one step per step, whatever
// the network does, and no client can gain speed by sending faster.

import type { ClientControlsInput } from "@/ClientControlsInput";
import { countPerfEvent } from "@/Perf";

/**
 * How many inputs a player's queue may hold. Enough to absorb the arrival
 * cadence (inputs land in 40 Hz tick batches of one or two while the
 * simulation drains one per 1/60 s sub-step) and a little network jitter;
 * small enough that a burst after a hiccup never adds more than this many
 * steps of input latency.
 */
export const PLAYER_INPUT_QUEUE_CAPACITY = 4 as const satisfies number;

export type TPlayerInputQueues = Record<string, ClientControlsInput[]>;

/**
 * Append newly arrived inputs (in arrival order) to each player's queue,
 * dropping the oldest entries beyond the capacity.
 */
export function enqueuePlayerInputs(
  queues: TPlayerInputQueues,
  arrivals: ReadonlyMap<string, readonly ClientControlsInput[]>,
  capacity: number = PLAYER_INPUT_QUEUE_CAPACITY,
): TPlayerInputQueues {
  const next: TPlayerInputQueues = { ...queues };
  for (const [uid, inputs] of arrivals) {
    if (inputs.length === 0) {
      continue;
    }
    const merged: ClientControlsInput[] = [...(next[uid] ?? []), ...inputs];
    if (merged.length > capacity) {
      // Steps the client predicted that the server will never run: each
      // one is a correction (a rubber-band) on that client
      countPerfEvent("input.dropped", merged.length - capacity);
    }
    next[uid] =
      merged.length > capacity ? merged.slice(merged.length - capacity) : merged;
  }
  return next;
}

/**
 * The input a player's next fixed step runs with: the oldest queued one
 * (removed from the queue), or the held input when nothing is queued.
 */
export function takeNextPlayerInput(
  queues: TPlayerInputQueues,
  uid: string,
  held: ClientControlsInput | undefined,
): ClientControlsInput | undefined {
  const queue: ClientControlsInput[] | undefined = queues[uid];
  if (!queue || queue.length === 0) {
    if (held) {
      // The step runs on the held input: the client's next input is late
      countPerfEvent("input.held");
    }
    return held;
  }
  const next: ClientControlsInput = queue[0]!;
  if (queue.length === 1) {
    delete queues[uid];
  } else {
    queues[uid] = queue.slice(1);
  }
  return next;
}
