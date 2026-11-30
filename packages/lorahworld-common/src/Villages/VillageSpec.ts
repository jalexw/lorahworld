// VillageSpec.ts
//
// What a kind of village is made of, as data (`IVillageStructureDefinition`
// in `@/Structures` carries one): its square and the centrepiece standing
// in it (a well, a fountain), the market stalls round it, the roads leading
// out, how far it may sprawl, the buildings it raises — its landmarks
// first, on the lots nearest the square, then houses and farms by weight —
// and the villagers who live there (see `@/Npcs`), each standing before the
// first of their homes the village has. The layout itself is rolled from a
// site's seed (`village-layout.ts`).

import type { NpcTypeId } from "@/Npcs/NpcTypeId";
import type { PrefabId } from "@/Prefabs/PrefabType";

/** A building the village rolls for its lots, and how often. */
export interface IVillageBuildingWeight {
  readonly prefab_id: PrefabId;
  readonly weight: number;
}

/** A villager, how likely the village is to have them, and where they live. */
export interface IVillageResidentSpec {
  readonly npc_type_id: NpcTypeId;
  /** The chance a village of this kind has them (1: every one). */
  readonly chance: number;
  /**
   * The buildings they stand before (the first of these the village built
   * that nobody else stands before); none, or none built, puts them on the
   * square.
   */
  readonly homes: readonly PrefabId[];
}

export interface IVillageSpec {
  /** The square: open ground every cell within this of the centre, either way. */
  readonly square_half_size: number;
  /** What stands in the square. */
  readonly centrepiece: PrefabId;
  /** Where the centrepiece stands from the centre (dx, dz). */
  readonly centrepiece_offset: readonly [number, number];
  /** How many market stalls stand round the square's edges (min, max). */
  readonly market_stalls: readonly [number, number];
  /** How many of the four roads (north, east, south, west) lead out of the square (min, max). */
  readonly roads: readonly [number, number];
  /** Each road is this many cells either side of its middle line. */
  readonly road_half_width: number;
  /** The farthest any of it lies from the centre, either way (in cells). */
  readonly max_extent: number;
  /** Built first, once each, on the first lots they fit — nearest the square. */
  readonly landmarks: readonly PrefabId[];
  /** Every other lot's building, by weight. */
  readonly buildings: readonly IVillageBuildingWeight[];
  /** The most buildings it raises (landmarks included; the centrepiece and stalls not). */
  readonly max_buildings: number;
  readonly residents: readonly IVillageResidentSpec[];
  /** How far apart the lamp posts stand along each road. */
  readonly lamp_spacing: number;
  /**
   * Ground on the square nothing stands on — no stall, villager or lamp
   * post (the spawn town's: where players appear), from the centre.
   */
  readonly keep_clear?: {
    readonly min_x: number;
    readonly min_z: number;
    readonly max_x: number;
    readonly max_z: number;
  };
}
