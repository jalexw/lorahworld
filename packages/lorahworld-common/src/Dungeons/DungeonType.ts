// DungeonType.ts
//
// The dungeons a rift can lead to, as data. A dungeon is a world of its own:
// a fixed-size map of halls walled in stone (laid out by hand,
// or rolled from the dungeon world's seed), a roster of monsters posted
// through it when the first adventurer arrives, and a rift back out that
// only opens once the dungeon's objective is met. Like every other registry,
// adding a dungeon is one entry: its layout (what the dungeon's terrain
// generator builds and where the monsters stand), its objective (what has to
// die before the way out opens — every monster, or just the bosses; see
// `objectives/`) and the numbers the wiki quotes. Rifts to dungeons open in
// the overworld (see
// `GameState/simulation/dungeon/`); the server creates the dungeon's world
// the first time someone steps through.

import type { MobTypeId } from "@/Combat/MobType";
import type { DungeonWallBlockType } from "@/Blocks/dungeon-block-types";
import type { TerrainType } from "@/Terrain";
import type { TerrainGeneratorId } from "@/Terrain/TerrainGeneratorId";
import type { DungeonObjectiveId } from "./objectives/DungeonObjective";
import type { ICastleDungeonLayoutSpec } from "./castle/CastleLayoutSpec";
import type { LootTableId } from "@/Structures/loot/LootTable";

export const dungeonTypeIds = [
  "old_crypt",
  "catacombs",
  "barrow",
  "spider_warren",
  "golem_forge",
  "demon_castle",
] as const satisfies readonly string[];

export type DungeonTypeId = (typeof dungeonTypeIds)[number];

/** What opens a dungeon to random rifts (see `IDungeonTypeDefinition.portal_unlock`). */
export type DungeonPortalUnlock = "all_others_cleared";

export function isDungeonTypeId(value: unknown): value is DungeonTypeId {
  return (
    typeof value === "string" &&
    (dungeonTypeIds as readonly string[]).includes(value)
  );
}

/**
 * A hand-drawn dungeon: the map as rows of characters, north (-z) first,
 * west (-x) on the left, one character per block column. The legend is
 * `FIXED_DUNGEON_MAP_LEGEND` (walls, floor, the entry, the exit rift and
 * braziers) plus this map's own monster letters.
 */
export interface IFixedDungeonLayoutSpec {
  readonly kind: "fixed";
  readonly rows: readonly string[];
  /** Which mob stands on each monster letter of the map. */
  readonly monsters: Readonly<Record<string, MobTypeId>>;
  /** The monster letters that mark the dungeon's bosses (none if omitted). */
  readonly bosses?: readonly string[];
}

/** One kind of monster a procedural dungeon's rooms are stocked from. */
export interface IDungeonRosterEntry {
  readonly mob_type_id: MobTypeId;
  readonly spawn_weight: number;
}

/**
 * A dungeon rolled afresh for every dungeon world, from its seed: rooms
 * scattered over a fixed-size map, joined by corridors. The first room is
 * where adventurers arrive; the room farthest from it (by walking) holds
 * the exit rift and the boss.
 */
export interface IProceduralDungeonLayoutSpec {
  readonly kind: "procedural";
  /** The map's size in blocks, walls included. */
  readonly width: number;
  readonly depth: number;
  /** How many rooms to try to fit (inclusive range). */
  readonly room_count: readonly [min: number, max: number];
  /** Each room's inside width and depth in blocks (inclusive range, odd). */
  readonly room_size: readonly [min: number, max: number];
  /** How wide the corridors joining the rooms are. */
  readonly corridor_width: number;
  /** How many monsters each room but the entry holds (inclusive range). */
  readonly monsters_per_room: readonly [min: number, max: number];
  /** What a room's monsters are rolled from. */
  readonly roster: readonly IDungeonRosterEntry[];
  /** The monster waiting beside the exit rift, if any. */
  readonly boss: MobTypeId | null;
  /** How many braziers light each room (inclusive range). */
  readonly braziers_per_room: readonly [min: number, max: number];
}

export type TDungeonLayoutSpec =
  | IFixedDungeonLayoutSpec
  | IProceduralDungeonLayoutSpec
  | ICastleDungeonLayoutSpec;

export interface IDungeonTypeDefinition {
  readonly dungeon_type_id: DungeonTypeId;
  /** The dungeon's name — also its world's name, so at most 32 characters. */
  readonly display_name: string;
  readonly description: string;
  /**
   * The id of the terrain generator that builds this dungeon (registered
   * with the other generators but left out of the public listing, like the
   * test worlds'). A dungeon world is stored with it.
   */
  readonly terrain_generator_id: TerrainGeneratorId;
  readonly layout: TDungeonLayoutSpec;
  /**
   * What has to die before the way out opens: `slay_all` the whole
   * roster, `slay_bosses` only its bosses (see `objectives/`).
   */
  readonly objective: DungeonObjectiveId;
  /** How many blocks tall the walls stand; the rock around is this high. */
  readonly wall_height: number;
  /** The block its walls are built of (standing because the dungeon's world disallows building). */
  readonly wall_block_type: DungeonWallBlockType;
  /** The ground underfoot in its halls. */
  readonly floor_terrain_type: TerrainType;
  /** How often a rift leads here, relative to the other dungeons. */
  readonly portal_weight: number;
  /**
   * Who a random rift here opens for (see `dungeon-unlocks.ts`): anyone
   * when absent; `all_others_cleared` — only near a player who has cleared
   * every other dungeon a random rift leads to (the Demon King's Castle,
   * the end of the road).
   */
  readonly portal_unlock?: DungeonPortalUnlock;
  /**
   * The loot table of the hoard chest that appears beside the way out once
   * the dungeon is cleared (see `dungeon-hoard.ts`) — where grimoires are
   * found.
   */
  readonly hoard_loot: LootTableId;
}
