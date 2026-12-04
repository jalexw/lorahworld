// PendingWorldSwaps.ts
//
// uid => where that player's next join should land instead of the default
// world. Written when a swap starts, consumed (once) by the join. Keyed by
// uid rather than socket id because the swap spans a leave-and-rejoin — and
// may even span a reconnect on a fresh socket.

/**
 * How long a recorded swap destination waits for the player's rejoin before
 * expiring. Generous against a slow remount/reconnect; once expired, the
 * player's next join lands in the default world like any other.
 */
export const PENDING_WORLD_SWAP_TTL_MS = 60_000 as const satisfies number;

/** A player's next join goes here instead of the default world. */
export interface IPendingWorldSwap {
  world_id: string;
  /** Where in it they arrive, when the portal said (a dungeon's way out). */
  arrival_position?: [number, number, number];
  /** Set when the swap is the tutorial's rift out: arriving finishes it. */
  completes_tutorial?: true;
  expires_at_ms: number;
}

/** How a swap's arrival goes, beyond the world it lands in. */
export interface IPendingWorldSwapArrival {
  arrival_position?: [number, number, number];
  completes_tutorial?: boolean;
}

export class PendingWorldSwaps {
  private readonly byUid: Map<string, IPendingWorldSwap> = new Map();

  /** Whether a swap for the player is pending and has not expired. */
  public isPending(uid: string, now: number = Date.now()): boolean {
    const pending: IPendingWorldSwap | undefined = this.byUid.get(uid);
    return pending !== undefined && pending.expires_at_ms > now;
  }

  /** Send the player's next join to `world_id` (replacing any earlier swap). */
  public record(
    uid: string,
    world_id: string,
    arrival: IPendingWorldSwapArrival,
    now: number = Date.now(),
  ): void {
    this.byUid.set(uid, {
      world_id,
      ...(arrival.arrival_position ? { arrival_position: arrival.arrival_position } : {}),
      ...(arrival.completes_tutorial ? { completes_tutorial: true as const } : {}),
      expires_at_ms: now + PENDING_WORLD_SWAP_TTL_MS,
    });
  }

  /**
   * The destination recorded for this player's next join, consumed exactly
   * once; null when none is pending (or it expired).
   */
  public take(uid: string, now: number = Date.now()): IPendingWorldSwap | null {
    const pending: IPendingWorldSwap | undefined = this.byUid.get(uid);
    if (!pending) {
      return null;
    }
    this.byUid.delete(uid);
    return pending.expires_at_ms <= now ? null : pending;
  }
}

export default PendingWorldSwaps;
