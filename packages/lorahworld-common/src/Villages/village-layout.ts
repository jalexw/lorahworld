// village-layout.ts
//
// A village laid out from its site's seed, in cells from its centre: its
// style, its square with its centrepiece, its streets (main roads, the
// trails they turn into, lanes), the buildings lining them — landmarks
// first, then outward from the centre —, the farm plots of its outskirts,
// the houses filling its quarters in, the market stalls, the villagers
// before their homes, and at last the decor its passes lay on it all
// (`decor/`). Where it stands changes nothing but what grows in it (its
// biome's `flora/`). Pure in the spec, the seed and the biome, and cached:
// every chunk a village covers asks for it.

import type { BiomeId } from "@/Terrain/ChunkTerrainGenerator/biomes/biome-registry";
import { createSeededRandom, integerInRange, type TSeededRandom } from "@/Terrain/ChunkTerrainGenerator/seeded-random";
import type { IVillageLayout, IVillageLot, IVillagePlan, IVillageRoad, IVillageTrail } from "./VillageLayout";
import type { IVillageSpec } from "./VillageSpec";
import { decorateVillage } from "./decor/decorate-village";
import { plantVillageStyle, villageFloraFor } from "./flora";
import { villageBuildingRect } from "./village-building";
import { squareFrontages, streetFrontages } from "./village-frontages";
import { rollVillageLanes } from "./village-lanes";
import { backLotFinder, type IVillageBackLotContext } from "./village-back-lots";
import { fillVillageBackLots } from "./village-infill";
import { fillVillageFrontages, placeVillageLandmark, type IVillageLotContext } from "./village-lots";
import { postVillageResidents } from "./village-people";
import { growRect, rectUnion, type IVillageRect } from "./village-rect";
import { villageCentrepiece, villageMarketStalls } from "./village-square";
import { rollVillageRoads } from "./village-streets";
import { VILLAGE_STYLES, type IVillageStyle } from "./village-styles";
import { rollVillageTrails } from "./village-trails";
import { rollVillageBuilding, villageZoneAt } from "./village-zones";

export type {
  IVillageLayout,
  IVillageLot,
  IVillagePlan,
  IVillageResidentPost,
  IVillageRoad,
  IVillageTrail,
  TVillageCell,
} from "./VillageLayout";

/** How many houses at most a village gives up to make room for the fewest farm plots its spec asks for. */
const MAX_LOTS_GIVEN_UP = 6 as const satisfies number;

interface IVillageStreets {
  readonly roads: readonly IVillageRoad[];
  readonly trails: readonly IVillageTrail[];
}

function layStreets(
  spec: IVillageSpec,
  random: TSeededRandom,
  extent: number,
  square: IVillageRect,
  limit: IVillageRect,
): IVillageStreets {
  const main = rollVillageRoads(spec, extent, random);
  const trails = rollVillageTrails(spec, main, limit, random);
  const lanes = rollVillageLanes({
    spec: spec.lanes,
    square,
    roads: main,
    closed: trails.map(({ rect }) => rect),
    limit,
    random,
  });
  return { roads: [...main, ...lanes], trails };
}

/** The buildings along the square and the streets, the farm plots, then the houses filling in behind them all. */
function buildLots(
  spec: IVillageSpec,
  random: TSeededRandom,
  extent: number,
  square: IVillageRect,
  limit: IVillageRect,
  { roads, trails }: IVillageStreets,
  style: IVillageStyle,
): { buildings: IVillageLot[]; plots: IVillageLot[] } {
  const buildings: IVillageLot[] = [];
  const count = integerInRange(spec.building_count, random());
  const zoneAt = (x: number, z: number) => villageZoneAt(spec.zones, extent, x, z);
  const context: IVillageLotContext = {
    random,
    limit,
    open_ground: [square, ...roads.map(({ rect }) => rect), ...trails.map(({ rect }) => rect)],
    buildings,
    zoneAt,
    rollBuilding: ({ zone }) =>
      rollVillageBuilding(
        spec.buildings,
        style,
        zone,
        (prefab_id) => buildings.filter((lot) => lot.prefab_id === prefab_id).length,
        random,
      ),
    max_buildings: count,
  };
  const back: IVillageBackLotContext = { random, limit, square, roads, trails, zoneAt };
  const frontages = [...squareFrontages(spec.square_half_size), ...roads.flatMap(streetFrontages)];
  for (const landmark of spec.landmarks) {
    if (!placeVillageLandmark(context, frontages, landmark)) {
      // No street has room for it: the village has it all the same, on a back lot
      const lot = backLotFinder(back, buildings, "back")({ prefab_id: landmark.prefab_id, max_path: 2 * extent });
      if (lot) {
        buildings.push(lot);
      }
    }
  }
  fillVillageFrontages(context, frontages);
  const layPlots = (): IVillageLot[] =>
    fillVillageBackLots(back, buildings, {
      kind: "plot",
      weights: spec.outskirts.plots,
      style,
      count: integerInRange(spec.outskirts.count, random()),
      max_path: spec.outskirts.max_path,
      anywhere: true,
    });
  let plots = layPlots();
  // A village its houses have filled gives the last of them up for its farms
  const landmarks = spec.landmarks.length;
  for (let given_up = 0; given_up < MAX_LOTS_GIVEN_UP && plots.length < spec.outskirts.count[0]; given_up++) {
    if (buildings.length <= landmarks) {
      break;
    }
    buildings.pop();
    plots = layPlots();
  }
  const infill = fillVillageBackLots(back, [...buildings, ...plots], {
    kind: "back",
    weights: spec.buildings,
    style,
    count: count - buildings.length,
    max_path: spec.max_back_path,
    anywhere: false,
  });
  return { buildings: [...buildings, ...infill], plots };
}

/**
 * Lay a village of this kind out from a seed (uncached). `max_extent`, when
 * the site gives one (`IVillageSite.max_extent`), holds the village closer
 * in than its spec's own `max_extent` would let it sprawl; `biome`
 * (`IVillageSite.biome`) says what grows in it — omitted, a green land's.
 */
export function planVillageLayout(
  spec: IVillageSpec,
  seed: number,
  max_extent?: number,
  biome?: BiomeId,
): IVillageLayout {
  const random = createSeededRandom(seed);
  const h = spec.square_half_size;
  const extent = Math.min(spec.max_extent, max_extent ?? spec.max_extent);
  const flora = villageFloraFor(biome);
  const style = plantVillageStyle(VILLAGE_STYLES[spec.styles[Math.floor(random() * spec.styles.length)]!], flora);
  const square: IVillageRect = { min_x: -h, min_z: -h, max_x: h, max_z: h };
  // A cell inside the extent: every building and street keeps one of its own round it
  const reach = extent - 1;
  const limit: IVillageRect = { min_x: -reach, min_z: -reach, max_x: reach, max_z: reach };
  const streets = layStreets(spec, random, extent, square, limit);
  const { roads, trails } = streets;
  const centrepiece = villageCentrepiece(spec);
  const keep_clear: IVillageRect[] = spec.keep_clear ? [spec.keep_clear] : [];
  const { buildings, plots } = buildLots(spec, random, extent, square, limit, streets, style);
  const stalls = villageMarketStalls(
    spec,
    random,
    roads.filter(({ kind }) => kind === "main").map(({ direction }) => direction),
    [villageBuildingRect(centrepiece), ...keep_clear],
    [...buildings, ...plots].map(({ path }) => path[path.length - 1]!),
  );
  const residents = postVillageResidents(
    spec,
    random,
    centrepiece,
    [...buildings, ...plots],
    [...[centrepiece, ...stalls].map(villageBuildingRect), ...keep_clear],
  );
  const bounds = rectUnion([
    square,
    ...trails.map(({ rect }) => rect),
    ...[...roads.map(({ rect }) => rect), ...[...buildings, ...plots].map(villageBuildingRect)].map((rect) =>
      growRect(rect, 1),
    ),
    ...[...buildings, ...plots].flatMap(({ path }) => path.map(([x, z]) => ({ min_x: x, max_x: x, min_z: z, max_z: z }))),
  ]);
  const plan: IVillagePlan = {
    style,
    flora,
    extent,
    square,
    roads,
    trails,
    centrepiece,
    stalls,
    buildings,
    plots,
    residents,
    bounds,
  };
  return { ...plan, ...decorateVillage(spec, plan, seed) };
}

const layouts = new Map<string, IVillageLayout>();
const MAX_CACHED_LAYOUTS = 64 as const satisfies number;

/** A village's layout, cached by its kind, seed, the extent its site holds it to and the biome it stands in. */
export function rollVillageLayout(
  kind: string,
  spec: IVillageSpec,
  seed: number,
  max_extent?: number,
  biome?: BiomeId,
): IVillageLayout {
  const key = `${kind}:${seed}:${max_extent ?? ""}:${biome ?? ""}`;
  let layout = layouts.get(key);
  if (!layout) {
    layout = planVillageLayout(spec, seed, max_extent, biome);
    if (layouts.size >= MAX_CACHED_LAYOUTS) {
      layouts.delete(layouts.keys().next().value!);
    }
    layouts.set(key, layout);
  }
  return layout;
}
