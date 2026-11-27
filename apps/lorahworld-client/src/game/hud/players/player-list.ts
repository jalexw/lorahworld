// player-list.ts
//
// The in-game player list's rows (pure): everyone connected, as the
// server's player list has them, said where they are relative to the
// local player and ordered by it — you, then the players in your world,
// then those in other worlds, those playing somewhere unsaid (unseen
// spectators), and last whoever is still in the lobby.

import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
// From their own modules, not the barrels: the lobby's list reads this too
import { DUNGEON_WORLD_ID_PREFIX } from "@lorahworld/common/Dungeons/dungeon-world-id";
import { TUTORIAL_WORLD_ID } from "@lorahworld/common/Tutorial/tutorial-ids";
import type { ServerPlayerListEntry } from "@/stores/useServerPlayerListStore";

/** Where a player is, from the local player's point of view. */
export type TPlayerWhereabouts = "here" | "other_world" | "playing" | "lobby";

export interface IPlayerListRow {
  uid: string;
  /** Null for a player still in the lobby (no character yet). */
  character_name: string | null;
  appearance: PlayerAppearanceDefinition | null;
  is_admin: boolean;
  is_you: boolean;
  whereabouts: TPlayerWhereabouts;
  /** The world they are in, when it is said and is not yours. */
  world: string | null;
}

const WHEREABOUTS_ORDER: Record<TPlayerWhereabouts, number> = {
  here: 0,
  other_world: 1,
  playing: 2,
  lobby: 3,
};

function whereaboutsOf(
  entry: ServerPlayerListEntry,
  is_you: boolean,
  local_world: string | null,
): TPlayerWhereabouts {
  if (!entry.character_name) {
    return "lobby";
  }
  if (is_you || (entry.world !== undefined && entry.world === local_world)) {
    return "here";
  }
  return entry.world !== undefined ? "other_world" : "playing";
}

/** The list's rows, ordered: you, your world, other worlds, unsaid, the lobby. */
export function buildPlayerListRows(
  players: readonly ServerPlayerListEntry[],
  local_uid: string,
  local_world: string | null,
): IPlayerListRow[] {
  const rows: IPlayerListRow[] = players.map((entry) => {
    const is_you: boolean = entry.uid === local_uid;
    const whereabouts: TPlayerWhereabouts = whereaboutsOf(entry, is_you, local_world);
    return {
      uid: entry.uid,
      character_name: entry.character_name ?? null,
      appearance: entry.character_appearance ?? null,
      is_admin: entry.is_admin,
      is_you,
      whereabouts,
      world: whereabouts === "other_world" ? (entry.world ?? null) : null,
    };
  });
  return rows.sort((a, b) => {
    if (a.is_you !== b.is_you) {
      return a.is_you ? -1 : 1;
    }
    const order: number = WHEREABOUTS_ORDER[a.whereabouts] - WHEREABOUTS_ORDER[b.whereabouts];
    if (order !== 0) {
      return order;
    }
    const world: number = (a.world ?? "").localeCompare(b.world ?? "");
    if (world !== 0) {
      return world;
    }
    return (a.character_name ?? a.uid).localeCompare(b.character_name ?? b.uid, undefined, {
      sensitivity: "base",
    });
  });
}

/** A world's name for the list: the tutorial and dungeons by what they are. */
export function describeWorld(world: string): string {
  if (world === TUTORIAL_WORLD_ID) {
    return "the tutorial";
  }
  if (world.startsWith(DUNGEON_WORLD_ID_PREFIX)) {
    return "a dungeon";
  }
  return world;
}

/** What the list says of where a player is: "Here", "In a dungeon"… */
export function describeWhereabouts(row: IPlayerListRow): string {
  switch (row.whereabouts) {
    case "here":
      return "Here";
    case "other_world":
      return row.world ? `In ${describeWorld(row.world)}` : "Playing";
    case "playing":
      return "Playing";
    case "lobby":
      return "In the lobby";
  }
}

/** How many of the rows are playing (in a world), and how many all told. */
export function countPlayersOnline(rows: readonly IPlayerListRow[]): {
  playing: number;
  online: number;
} {
  return {
    playing: rows.filter((row) => row.whereabouts !== "lobby").length,
    online: rows.length,
  };
}
