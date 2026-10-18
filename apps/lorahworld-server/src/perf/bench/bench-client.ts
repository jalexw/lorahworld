// bench-client.ts
//
// A simulated client for the walk benchmark that streams at a larger render
// distance than the server pushes — the client's TerrainProvider and
// ChunkStreaming in miniature: it remembers the chunks its payloads
// covered, asks for everything missing in its square when it first spawns,
// and on every chunk border crossing asks for whatever is still missing
// except the chunks the server pushes for that crossing.

import ChunkCoordinates from "@lorahworld/common/ChunkCoordinates";
import type { ILorahworldServerGameState } from "@lorahworld/common/GameState";
import type { StampedQueryTerrainRequest } from "@lorahworld/common/Terrain";
import type { WorldId } from "@lorahworld/common/WorldDefinition";
import type { IBenchTerrainPayload } from "./bench-broadcaster";

type TChunkPair = readonly [number, number];

export interface IBenchClientOpts {
  uid: string;
  world_id: WorldId;
  /** The client's render distance in chunks (what it queries out to). */
  query_radius: number;
  /** The server's push radius (config.chunk_render_distance). */
  push_radius: number;
  chunk_size: number;
}

function withinSquare(x: number, y: number, center: TChunkPair, radius: number): boolean {
  return Math.abs(x - center[0]) <= radius && Math.abs(y - center[1]) <= radius;
}

export class BenchStreamingClient {
  private readonly loaded = new Set<string>();
  private lastChunk: TChunkPair | null = null;

  public constructor(private readonly opts: IBenchClientOpts) {}

  /** Mark the chunks a terrainLoaded payload covered as held. */
  public receive(chunks: readonly TChunkPair[]): void {
    for (const [x, y] of chunks) {
      this.loaded.add(`${x},${y}`);
    }
  }

  /** How many chunks of the client's square around a position it lacks. */
  public missingAround(position: readonly [number, number, number]): number {
    const center = this.chunkOf(position);
    const r: number = this.opts.query_radius;
    let missing = 0;
    for (let x = center[0] - r; x <= center[0] + r; x++) {
      for (let y = center[1] - r; y <= center[1] + r; y++) {
        if (!this.loaded.has(`${x},${y}`)) missing++;
      }
    }
    return missing;
  }

  /**
   * The query the client sends after standing at `position` (null when it
   * has not changed chunk or lacks nothing): the first one asks for the
   * whole square, later ones exclude the chunks the crossing pushes.
   */
  public queryAt(position: readonly [number, number, number]): StampedQueryTerrainRequest | null {
    const center = this.chunkOf(position);
    const previous: TChunkPair | null = this.lastChunk;
    if (previous && previous[0] === center[0] && previous[1] === center[1]) {
      return null;
    }
    this.lastChunk = center;
    const { query_radius: r, push_radius } = this.opts;
    const ranges: { min: [number, number]; max: [number, number] }[] = [];
    for (let y = center[1] - r; y <= center[1] + r; y++) {
      let runStart: number | null = null;
      for (let x = center[0] - r; x <= center[0] + r + 1; x++) {
        const pushed: boolean =
          previous !== null &&
          withinSquare(x, y, center, push_radius) &&
          !withinSquare(x, y, previous, push_radius);
        const missing: boolean = x <= center[0] + r && !pushed && !this.loaded.has(`${x},${y}`);
        if (missing && runStart === null) {
          runStart = x;
        } else if (!missing && runStart !== null) {
          ranges.push({ min: [runStart, y], max: [x - 1, y] });
          runStart = null;
        }
      }
    }
    const [first, ...rest] = ranges;
    if (!first) {
      return null;
    }
    return {
      type: "queryTerrain",
      world: this.opts.world_id,
      ranges: [first, ...rest],
      uid: this.opts.uid,
      is_admin: false,
    };
  }

  private chunkOf(position: readonly [number, number, number]): TChunkPair {
    const chunk = ChunkCoordinates.fromWorldPositionTuple(
      [position[0], position[1], position[2]],
      this.opts.chunk_size,
    );
    return [chunk.x, chunk.y];
  }
}

/** Every player's simulated client. */
export class BenchClients {
  private readonly clients: Map<string, BenchStreamingClient>;

  public constructor(opts: readonly IBenchClientOpts[]) {
    this.clients = new Map(opts.map((o) => [o.uid, new BenchStreamingClient(o)]));
  }

  public get size(): number {
    return this.clients.size;
  }

  /** Hand each terrain payload to the client it was for. */
  public deliver(payloads: readonly IBenchTerrainPayload[]): void {
    for (const { event, to_uid } of payloads) {
      if (to_uid) this.clients.get(to_uid)?.receive(event.chunks ?? []);
    }
  }

  /** The queries the clients send after the tick that just ran. */
  public queries(state: ILorahworldServerGameState): StampedQueryTerrainRequest[] {
    const queries: StampedQueryTerrainRequest[] = [];
    for (const [uid, client] of this.clients) {
      const position = state.player_positions[uid]?.position;
      const query = position ? client.queryAt(position) : null;
      if (query) queries.push(query);
    }
    return queries;
  }

  /** The most chunks any client lacks in its square right now. */
  public mostChunksMissing(state: ILorahworldServerGameState): number {
    let most = 0;
    for (const [uid, client] of this.clients) {
      const position = state.player_positions[uid]?.position;
      if (position) most = Math.max(most, client.missingAround(position));
    }
    return most;
  }
}
