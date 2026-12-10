// compute-interest.ts
//
// Who is in range of whom, a tick at a time (pure). Every player in the
// world is a viewer: in range of them are themselves, the members of their
// party (the party frames and the map follow them wherever they are in the
// world) and every other player and mob standing within their range (see
// interest-geometry.ts). From the last tick's views it also works out what
// came into range — a player's state goes to whoever just started seeing
// them, though it has not changed — and what went out of range, which the
// viewer's client must forget.

import {
  arePlayersInSameParty,
  type ILorahworldServerGameState,
} from "@lorahworld/common/GameState";
import type { TChunkPair } from "../terrain-queries";
import { chunkPairOf, isWithinInterest } from "./interest-geometry";

/** What is in range of one viewer. */
export interface IViewerInterest {
  /** Players in range, the viewer themselves always among them. */
  readonly players: ReadonlySet<string>;
  readonly mobs: ReadonlySet<string>;
}

/** Players and mobs that went out of a viewer's range (and are still in the world). */
export interface IOutOfRange {
  readonly players: readonly string[];
  readonly mobs: readonly string[];
}

export interface IInterestUpdate {
  /** Viewer uid → what is in range of them now: next tick's `previous`. */
  readonly views: ReadonlyMap<string, IViewerInterest>;
  /** Player uid → the viewers they are in range of (themselves included). */
  readonly playerAudiences: ReadonlyMap<string, readonly string[]>;
  /** Player uid → the viewers they came into range of this tick (themselves, on arriving). */
  readonly playerNewAudiences: ReadonlyMap<string, readonly string[]>;
  /** Mob id → the viewers it is in range of. */
  readonly mobAudiences: ReadonlyMap<string, readonly string[]>;
  /** Viewer uid → what went out of their range this tick, for viewers who lost anything. */
  readonly outOfRange: ReadonlyMap<string, IOutOfRange>;
}

export type TInterestState = Pick<
  ILorahworldServerGameState,
  "users" | "player_positions" | "player_spawn_locations" | "player_parties" | "mobs"
>;

export interface IComputeInterestOpts {
  state: TInterestState;
  /** Last tick's views (empty on the first tick). */
  previous: ReadonlyMap<string, IViewerInterest>;
  /** A viewer's range, in chunk rings. */
  rangeOf: (uid: string) => number;
  chunk_size: number;
}

/**
 * Where a viewer sees from: where they stand — or, before their first spawn,
 * where they will (so the arrival's swoop down shows what is about there).
 */
function viewerChunk(state: TInterestState, uid: string, chunk_size: number): TChunkPair | null {
  const position = state.player_positions[uid]?.position ?? state.player_spawn_locations[uid];
  return position ? chunkPairOf(position, chunk_size) : null;
}

function pushTo(map: Map<string, string[]>, key: string, value: string): void {
  const list = map.get(key);
  if (list) {
    list.push(value);
  } else {
    map.set(key, [value]);
  }
}

export function computeInterest({ state, previous, rangeOf, chunk_size }: IComputeInterestOpts): IInterestUpdate {
  const users: ReadonlySet<string> = new Set(state.users);
  // Only players who stand somewhere can be seen from afar
  const playerChunks = new Map<string, TChunkPair>();
  for (const uid of state.users) {
    const position = state.player_positions[uid]?.position;
    if (position) {
      playerChunks.set(uid, chunkPairOf(position, chunk_size));
    }
  }
  const mobChunks: [string, TChunkPair][] = Object.values(state.mobs).map((mob) => [
    mob.mob_id,
    chunkPairOf(mob.position, chunk_size),
  ]);

  const views = new Map<string, IViewerInterest>();
  const playerAudiences = new Map<string, string[]>();
  const playerNewAudiences = new Map<string, string[]>();
  const mobAudiences = new Map<string, string[]>();
  const outOfRange = new Map<string, IOutOfRange>();

  for (const viewer of state.users) {
    const before: IViewerInterest | undefined = previous.get(viewer);
    const from: TChunkPair | null = viewerChunk(state, viewer, chunk_size);
    const range: number = rangeOf(viewer);

    const players = new Set<string>([viewer]);
    for (const other of state.users) {
      if (other === viewer) {
        continue;
      }
      const at: TChunkPair | undefined = playerChunks.get(other);
      if (
        arePlayersInSameParty(state, viewer, other) ||
        (from !== null && at !== undefined && isWithinInterest(from, at, range, before?.players.has(other) ?? false))
      ) {
        players.add(other);
      }
    }
    const mobs = new Set<string>();
    if (from !== null) {
      for (const [mob_id, at] of mobChunks) {
        if (isWithinInterest(from, at, range, before?.mobs.has(mob_id) ?? false)) {
          mobs.add(mob_id);
        }
      }
    }
    views.set(viewer, { players, mobs });

    for (const uid of players) {
      pushTo(playerAudiences, uid, viewer);
      if (!before?.players.has(uid)) {
        pushTo(playerNewAudiences, uid, viewer);
      }
    }
    for (const mob_id of mobs) {
      pushTo(mobAudiences, mob_id, viewer);
    }

    // What the viewer must now forget: only what is still in the world —
    // a player who left or a mob that died or despawned is announced to
    // everyone already (`playerLeft`, `mobDespawned`)
    if (before) {
      const lostPlayers: string[] = [...before.players].filter(
        (uid: string): boolean => !players.has(uid) && users.has(uid),
      );
      const lostMobs: string[] = [...before.mobs].filter(
        (mob_id: string): boolean => !mobs.has(mob_id) && mob_id in state.mobs,
      );
      if (lostPlayers.length > 0 || lostMobs.length > 0) {
        outOfRange.set(viewer, { players: lostPlayers, mobs: lostMobs });
      }
    }
  }

  return { views, playerAudiences, playerNewAudiences, mobAudiences, outOfRange };
}
