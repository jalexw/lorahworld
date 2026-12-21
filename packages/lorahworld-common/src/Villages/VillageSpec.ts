// VillageSpec.ts
//
// What a kind of village is made of, as data (`IVillageStructureDefinition`
// in `@/Structures` carries one): its square and the centrepiece standing
// in it (a well, a fountain), the market stalls round it, the streets — the
// main roads leading out, the lanes branching off them, the trails they
// turn into — how far it may sprawl and how it thins out on the way (its
// zones), the buildings it raises — its landmarks first, then houses by
// weight —, the plots of its outskirts, the styles it may be built in, and
// the villagers who live there (see `@/Npcs`), each standing before the
// first of their homes the village has. The layout itself is rolled from a
// site's seed (`village-layout.ts`).

import type { NpcTypeId } from "@/Npcs/NpcTypeId";
import type { PrefabId } from "@/Prefabs/PrefabType";
import type { IVillageStreetscape } from "./decor/streets/VillageStreetscape";
import type { IVillageRect } from "./village-rect";
import type { TVillageStyleId } from "./village-styles";

/** The rings of a village, from its middle out. */
export const villageZones = ["core", "inner", "outer"] as const;
export type TVillageZone = (typeof villageZones)[number];

/** A range rolled from, both ends included. */
export type TVillageRange = readonly [min: number, max: number];

/** One ring of a village: how far out it lies, and how loosely it is built. */
export interface IVillageZoneSpec {
  readonly zone: TVillageZone;
  /** Where it ends, as a share of the village's extent (the last one reaches on past its own). */
  readonly reach: number;
  /** The free cells between neighbouring lots (1 at least: every building keeps a level cell round it). */
  readonly lot_gap: TVillageRange;
  /** How many cells further back than right on the street a building stands. */
  readonly setback: TVillageRange;
}

/** A building the village rolls for its lots, and how often. */
export interface IVillageBuildingWeight {
  readonly prefab_id: PrefabId;
  readonly weight: number;
  /** The zones it is built in; omitted, anywhere. */
  readonly zones?: readonly TVillageZone[];
  /** The most the village has of it, a landmark of its kind counted (one windmill, one tavern); omitted, no limit. */
  readonly most?: number;
}

/** A building every village of this kind has, once. */
export interface IVillageLandmark {
  readonly prefab_id: PrefabId;
  /** The zones it is built in if it fits one of them (anywhere else if not); omitted, as near the square as it fits. */
  readonly zones?: readonly TVillageZone[];
}

/** The side streets off the main roads. */
export interface IVillageLaneSpec {
  /** How many of them (min, max) — fewer where no more fit. */
  readonly count: TVillageRange;
  /** How many cells across. */
  readonly width: number;
  /** How long one runs before it ends, unless it meets another street first (never shorter than the least). */
  readonly length: TVillageRange;
  /** The free cells kept between a lane and the square or any street beside it: room for a lot. */
  readonly spacing: number;
}

/** The farm plots set on free ground once the streets are lined: in their zones, or anywhere when those have no room. */
export interface IVillageOutskirtsSpec {
  readonly count: TVillageRange;
  readonly plots: readonly IVillageBuildingWeight[];
  /** The longest footpath joining one to a street or a trail. */
  readonly max_path: number;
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
  readonly market_stalls: TVillageRange;
  /** How many of the four main roads (north, east, south, west) lead out of the square (min, max). */
  readonly roads: TVillageRange;
  /** Each main road is this many cells either side of its middle line. */
  readonly road_half_width: number;
  /** How far from the centre a main road ends, as a share of the extent. */
  readonly road_reach: TVillageRange;
  /** How far a main road carries on past its end as a dirt trail. */
  readonly trail_length: TVillageRange;
  readonly lanes: IVillageLaneSpec;
  /** The farthest any of it lies from the centre, either way (in cells). */
  readonly max_extent: number;
  /** Its rings, from the middle out. */
  readonly zones: readonly IVillageZoneSpec[];
  /** Built first, once each. */
  readonly landmarks: readonly IVillageLandmark[];
  /** Every other lot's building, by weight. */
  readonly buildings: readonly IVillageBuildingWeight[];
  /** How many buildings it raises, room allowing (landmarks included; the centrepiece, stalls and plots not). */
  readonly building_count: TVillageRange;
  /** The longest footpath joining a house on a back lot to the street or the square. */
  readonly max_back_path: number;
  readonly outskirts: IVillageOutskirtsSpec;
  /** The styles it may be built in: each village rolls one (see `village-styles.ts`). */
  readonly styles: readonly TVillageStyleId[];
  readonly residents: readonly IVillageResidentSpec[];
  /** How far apart the lamp posts stand along each street. */
  readonly lamp_spacing: number;
  /** What its square and streets are paved and furnished with; omitted, bare gravel and dirt. */
  readonly streetscape?: IVillageStreetscape;
  /**
   * Ground on the square nothing stands on — no stall, villager or decor
   * (the spawn town's: where players appear), from the centre.
   */
  readonly keep_clear?: IVillageRect;
}
