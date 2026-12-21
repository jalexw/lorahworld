// village-layout.ts
//
// A village laid out from its site's seed, in cells from its centre: the
// square with its centrepiece and market stalls, the roads leading out,
// the buildings lining the square and the roads (landmarks first, nearest
// the square), the villagers before their homes or round the centrepiece,
// the lamp posts along the roads, and the bounds of it all. Pure in the
// spec and the seed, and cached: every chunk a village covers asks for it.

import type { PrefabId } from "@/Prefabs/PrefabType";
import { createSeededRandom, type TSeededRandom } from "@/Terrain/ChunkTerrainGenerator/seeded-random";
import type { NpcTypeId } from "@/Npcs/NpcTypeId";
import type { IVillageSpec } from "./VillageSpec";
import {
  villageBuildingFrontPost,
  villageBuildingRect,
  type IVillageBuilding,
} from "./village-building";
import {
  roadFrontages,
  roadRect,
  squareFrontages,
  villageRoadDirections,
  type TVillageRoadDirection,
} from "./village-frontages";
import { fillVillageFrontage } from "./village-lots";
import { villageCentrepiece, villageMarketStalls, villageSquarePosts } from "./village-square";
import { villageLampPosts } from "./village-lamps";
import { rectUnion, type IVillageRect } from "./village-rect";

/** A villager's place: their cell (from the centre) and which way they face. */
export interface IVillageResidentPost {
  readonly npc_type_id: NpcTypeId;
  readonly x: number;
  readonly z: number;
  readonly facing_yaw: number;
}

export interface IVillageRoad {
  readonly direction: TVillageRoadDirection;
  readonly rect: IVillageRect;
}

export interface IVillageLayout {
  readonly square: IVillageRect;
  readonly roads: readonly IVillageRoad[];
  readonly centrepiece: IVillageBuilding;
  readonly stalls: readonly IVillageBuilding[];
  /** The houses, farms and landmarks along the square and the roads. */
  readonly buildings: readonly IVillageBuilding[];
  readonly residents: readonly IVillageResidentPost[];
  /** The cells (x, z) the lamp posts stand in. */
  readonly lamp_posts: readonly (readonly [number, number])[];
  /** Everything of it. */
  readonly bounds: IVillageRect;
}

function rollWeighted(spec: IVillageSpec, random: TSeededRandom): PrefabId {
  const total = spec.buildings.reduce((sum, entry) => sum + entry.weight, 0);
  let roll = random() * total;
  for (const entry of spec.buildings) {
    roll -= entry.weight;
    if (roll < 0) {
      return entry.prefab_id;
    }
  }
  return spec.buildings[spec.buildings.length - 1]!.prefab_id;
}

function rollRoads(spec: IVillageSpec, random: TSeededRandom): TVillageRoadDirection[] {
  const [min, max] = spec.roads;
  const count = min + Math.floor(random() * (max - min + 1));
  const pool: TVillageRoadDirection[] = [...villageRoadDirections];
  const roads: TVillageRoadDirection[] = [];
  while (roads.length < count && pool.length > 0) {
    roads.push(pool.splice(Math.floor(random() * pool.length), 1)[0]!);
  }
  return villageRoadDirections.filter((direction) => roads.includes(direction));
}

function residentPosts(
  spec: IVillageSpec,
  random: TSeededRandom,
  centrepiece: IVillageBuilding,
  buildings: readonly IVillageBuilding[],
  taken: readonly IVillageRect[],
): IVillageResidentPost[] {
  const claimed = new Set<IVillageBuilding>();
  const square = villageSquarePosts(spec, centrepiece, taken);
  const posts: IVillageResidentPost[] = [];
  for (const resident of spec.residents) {
    if (random() >= resident.chance) {
      continue;
    }
    const home = resident.homes
      .map((prefab_id) => buildings.find((building) => building.prefab_id === prefab_id && !claimed.has(building)))
      .find((building) => building !== undefined);
    if (home) {
      claimed.add(home);
      posts.push({ npc_type_id: resident.npc_type_id, ...villageBuildingFrontPost(home) });
      continue;
    }
    const spot = square.shift();
    if (spot) {
      posts.push({ npc_type_id: resident.npc_type_id, ...spot });
    }
  }
  return posts;
}

/**
 * Lay a village of this kind out from a seed (uncached). `max_extent`, when
 * the site gives one (`IVillageSite.max_extent`), holds the village closer
 * in than its spec's own `max_extent` would let it sprawl.
 */
export function planVillageLayout(spec: IVillageSpec, seed: number, max_extent?: number): IVillageLayout {
  const random = createSeededRandom(seed);
  const h = spec.square_half_size;
  const w = spec.road_half_width;
  const extent = Math.min(spec.max_extent, max_extent ?? spec.max_extent);
  const square: IVillageRect = { min_x: -h, min_z: -h, max_x: h, max_z: h };
  const directions = rollRoads(spec, random);
  const roads: IVillageRoad[] = directions.map((direction) => ({
    direction,
    rect: roadRect(direction, h, w, extent),
  }));
  const centrepiece = villageCentrepiece(spec);
  const keep_clear: IVillageRect[] = spec.keep_clear ? [spec.keep_clear] : [];
  const stalls = villageMarketStalls(spec, random, directions, [
    villageBuildingRect(centrepiece),
    ...keep_clear,
  ]);
  const buildings: IVillageBuilding[] = [];
  const context = {
    random,
    limit: { min_x: -extent, min_z: -extent, max_x: extent, max_z: extent },
    open_ground: [square, ...roads.map((road) => road.rect)],
    buildings,
    landmarks: [...spec.landmarks],
    rollBuilding: () => rollWeighted(spec, random),
    max_buildings: spec.max_buildings,
  };
  for (const frontage of squareFrontages(h, h + 4)) {
    fillVillageFrontage(context, frontage);
  }
  for (const direction of directions) {
    for (const frontage of roadFrontages(direction, h, w, extent)) {
      fillVillageFrontage(context, frontage);
    }
  }
  const taken: IVillageRect[] = [
    villageBuildingRect(centrepiece),
    ...stalls.map(villageBuildingRect),
    ...keep_clear,
  ];
  const residents = residentPosts(spec, random, centrepiece, buildings, taken);
  const lamp_posts = villageLampPosts(spec, roads, [...buildings, ...stalls, centrepiece], residents, keep_clear);
  const bounds = rectUnion([
    square,
    ...roads.map((road) => road.rect),
    ...[centrepiece, ...stalls, ...buildings].map(villageBuildingRect),
  ]);
  return { square, roads, centrepiece, stalls, buildings, residents, lamp_posts, bounds };
}

const layouts = new Map<string, IVillageLayout>();
const MAX_CACHED_LAYOUTS = 64 as const satisfies number;

/** A village's layout, cached by its kind, seed and the extent its site holds it to. */
export function rollVillageLayout(
  kind: string,
  spec: IVillageSpec,
  seed: number,
  max_extent?: number,
): IVillageLayout {
  const key = `${kind}:${seed}:${max_extent ?? ""}`;
  let layout = layouts.get(key);
  if (!layout) {
    layout = planVillageLayout(spec, seed, max_extent);
    if (layouts.size >= MAX_CACHED_LAYOUTS) {
      layouts.delete(layouts.keys().next().value!);
    }
    layouts.set(key, layout);
  }
  return layout;
}
