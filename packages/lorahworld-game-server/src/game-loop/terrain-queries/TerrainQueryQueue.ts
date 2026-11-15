// TerrainQueryQueue.ts
//
// The chunks clients have asked for (queryTerrain) and not been sent yet,
// per player. A client streaming at a large render distance asks for its
// whole square when it spawns and for a long column on every border
// crossing; answering that in the tick it arrives in stalled the tick
// (720 chunks in one 150-370 ms tick at a render distance of 14), so the
// game loop keeps what it owes here and sends it a budget's worth at a time
// (answer-terrain-queries.ts), nearest the player first. A later query
// merges into what is still owed, so a chunk asked for twice is sent once.
//
// It also remembers how far each player's latest query reached — their
// client's render distance — so chunk preloading can generate ahead of it.

import type { ChunkId } from "@lorahworld/common/ChunkCoordinates";

export type TChunkPair = readonly [number, number];

function chunkId([x, y]: TChunkPair): ChunkId {
  return `(${x},${y})`;
}

/** Chebyshev distance between two chunks: the ring one sits in around the other. */
export function chunkRing(a: TChunkPair, b: TChunkPair): number {
  return Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
}

function distanceSquared(a: TChunkPair, b: TChunkPair): number {
  return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
}

interface IOwedChunks {
  /** Still to send from `next` on, nearest the player (as of their latest query) first. */
  chunks: TChunkPair[];
  next: number;
  /** Ids of the chunks still owed, so a chunk asked for again is not owed twice. */
  ids: Set<ChunkId>;
  /** Answered wherever the chunks lie (an admin's query), not only near the player. */
  is_admin: boolean;
}

export interface IEnqueueTerrainQueryOpts {
  is_admin: boolean;
  /** The chunk the player stands in; null when they have no position (an admin asking from afar). */
  center: TChunkPair | null;
  /** Most chunks owed to one player: beyond it the farthest are dropped. */
  max_owed: number;
  /** The farthest render distance recorded for a player (the query distance cap). */
  max_radius: number;
}

export class TerrainQueryQueue {
  private readonly owed = new Map<string, IOwedChunks>();
  private readonly radii = new Map<string, number>();
  private turn = 0;

  /** Owe a player the chunks of their query (already clamped to what they may ask for). */
  public enqueue(uid: string, chunks: readonly TChunkPair[], opts: IEnqueueTerrainQueryOpts): void {
    if (chunks.length === 0) {
      return;
    }
    const previous: IOwedChunks | undefined = this.owed.get(uid);
    const entry: IOwedChunks = {
      chunks: previous ? previous.chunks.slice(previous.next) : [],
      next: 0,
      ids: previous?.ids ?? new Set(),
      is_admin: opts.is_admin,
    };
    for (const pair of chunks) {
      const id: ChunkId = chunkId(pair);
      if (!entry.ids.has(id)) {
        entry.ids.add(id);
        entry.chunks.push([pair[0], pair[1]]);
      }
    }
    const center: TChunkPair | null = opts.center;
    if (center) {
      // Nearest first by straight-line distance, so the view fills out as
      // a widening circle (a stable sort keeps rows in order within one)
      entry.chunks.sort((a, b) => distanceSquared(a, center) - distanceSquared(b, center));
      let reach = 0;
      for (const pair of chunks) {
        reach = Math.max(reach, chunkRing(pair, center));
      }
      this.radii.set(uid, Math.min(reach, opts.max_radius));
    }
    for (const dropped of entry.chunks.splice(opts.max_owed)) {
      entry.ids.delete(chunkId(dropped));
    }
    this.owed.set(uid, entry);
  }

  /**
   * How far (Chebyshev, in chunks) the player's latest query reached from
   * where they stood: their client's render distance. Unset until they ask
   * for anything (a client within the server's push radius never does).
   */
  public queryRadius(uid: string): number | undefined {
    return this.radii.get(uid);
  }

  /** How many chunks are owed to a player, or to everyone. */
  public owedCount(uid?: string): number {
    if (uid !== undefined) {
      const entry = this.owed.get(uid);
      return entry ? entry.chunks.length - entry.next : 0;
    }
    let total = 0;
    for (const entry of this.owed.values()) {
      total += entry.chunks.length - entry.next;
    }
    return total;
  }

  public isAdmin(uid: string): boolean {
    return this.owed.get(uid)?.is_admin ?? false;
  }

  /**
   * The players owed chunks, starting one further along each call, so that
   * under a budget nobody waits behind the same player every tick.
   */
  public playersInTurn(): string[] {
    const uids: string[] = [...this.owed.keys()];
    if (uids.length === 0) {
      return [];
    }
    const start: number = this.turn % uids.length;
    this.turn = start + 1;
    return [...uids.slice(start), ...uids.slice(0, start)];
  }

  /** Take the next chunk owed to a player (nearest first), if any. */
  public shift(uid: string): TChunkPair | undefined {
    const entry = this.owed.get(uid);
    if (!entry) {
      return undefined;
    }
    const pair: TChunkPair | undefined = entry.chunks[entry.next];
    if (!pair) {
      this.owed.delete(uid);
      return undefined;
    }
    entry.next += 1;
    entry.ids.delete(chunkId(pair));
    if (entry.next >= entry.chunks.length) {
      this.owed.delete(uid);
    }
    return pair;
  }

  /** Drop everything owed to a player (they lost their position), keeping their render distance. */
  public clear(uid: string): void {
    this.owed.delete(uid);
  }

  /** Forget a player entirely (they left the world). */
  public forget(uid: string): void {
    this.owed.delete(uid);
    this.radii.delete(uid);
  }
}
