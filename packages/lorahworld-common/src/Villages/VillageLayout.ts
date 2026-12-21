// VillageLayout.ts
//
// A village as laid out (see `village-layout.ts`), in cells from its
// centre: its square, streets, buildings, outskirts, people and decor. The
// plan is all of it but the decor — what the decor passes (`decor/`) read;
// the layout is the plan with their work done.

import type { NpcTypeId } from "@/Npcs/NpcTypeId";
import type { TerrainType } from "@/Terrain";
import type { TVillageZone } from "./VillageSpec";
import type { IVillageBuilding } from "./village-building";
import type { IVillageCells, TVillageCellKey } from "./village-cells";
import type { TVillageRoadDirection } from "./village-streets";
import type { IVillageRect } from "./village-rect";
import type { IVillageStyle } from "./village-styles";
import type { IVillageFlora } from "./flora";
import type { IVillageLaidDecorBlock } from "./decor/VillageDecor";

/** A cell of a layout, from the village's centre. */
export type TVillageCell = readonly [x: number, z: number];

/** A villager's place: their cell (from the centre) and which way they face. */
export interface IVillageResidentPost {
  readonly npc_type_id: NpcTypeId;
  readonly x: number;
  readonly z: number;
  readonly facing_yaw: number;
}

export interface IVillageRoad {
  /** A main road leads out of the square; a lane branches off another street. */
  readonly kind: "main" | "lane";
  /** Which way it runs, from the square or the street it leaves. */
  readonly direction: TVillageRoadDirection;
  readonly rect: IVillageRect;
  /** Whether its far end meets another street. */
  readonly joined: boolean;
}

/** A dirt track carrying a main road on towards the wilds: surface alone. */
export interface IVillageTrail {
  readonly direction: TVillageRoadDirection;
  /** Its unbroken part, nearest the road first. */
  readonly cells: readonly TVillageCell[];
  /** The scattered patches it breaks up into. */
  readonly patches: readonly TVillageCell[];
  /** All of it. */
  readonly rect: IVillageRect;
}

/**
 * A building on its lot: along a street or the square (`frontage`), behind
 * those and reached by a footpath (`back`), or a farm plot of the outskirts
 * (`plot`).
 */
export interface IVillageLot extends IVillageBuilding {
  readonly kind: "frontage" | "back" | "plot";
  readonly zone: TVillageZone;
  /** How many cells further back than right on the street it stands (0 off the streets). */
  readonly setback: number;
  /** The footpath from before its door to the street, the square or the trail it is reached from. */
  readonly path: readonly TVillageCell[];
}

export interface IVillagePlan {
  /** What it is built of, its palette already planted with what grows where it stands. */
  readonly style: IVillageStyle;
  /** What grows where it stands. */
  readonly flora: IVillageFlora;
  /** How far from the centre it may reach, either way (its zones are shares of this). */
  readonly extent: number;
  readonly square: IVillageRect;
  /** The main roads first, then the lanes. */
  readonly roads: readonly IVillageRoad[];
  readonly trails: readonly IVillageTrail[];
  readonly centrepiece: IVillageBuilding;
  readonly stalls: readonly IVillageBuilding[];
  /** The houses, shops and landmarks along the square and the streets, and those on back lots behind them. */
  readonly buildings: readonly IVillageLot[];
  /** The farm plots of its outskirts. */
  readonly plots: readonly IVillageLot[];
  readonly residents: readonly IVillageResidentPost[];
  /** Everything of it, with the cell of ground kept round each building and street. */
  readonly bounds: IVillageRect;
}

export interface IVillageLayout extends IVillagePlan {
  /** The cells (x, z) the lamp posts stand in. */
  readonly lamp_posts: readonly TVillageCell[];
  /** The blocks its decor passes laid, in the order they ran. */
  readonly decor: readonly IVillageLaidDecorBlock[];
  /** What its ground is made of where it is not the land's own, by `villageCellKey`. */
  readonly surfaces: ReadonlyMap<TVillageCellKey, TerrainType>;
  /** What each of its cells is used for. */
  readonly cells: IVillageCells;
}
