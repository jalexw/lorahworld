// fountain-sources.ts
//
// Which fountains play where the viewer can see (or hear) them: the nearest
// few water fountains among the loaded blocks, each chunk filtered for its
// fountains once (`createPerChunkBlockFilter`), with a seed hashed from the
// cell so neighbouring fountains never splash in step. The spray
// (`FountainSpray.tsx`) and the ambience's fountain bed (`game/audio/
// ambience/`) both pick from here. Pure.

import { blockCellCenter, type WorldBlockDefinition } from "@lorahworld/common/Blocks";
import { createPerChunkBlockFilter, type TBlockChunks } from "@/stores/block-chunks";
import { atmosphereHash } from "@/game/world/atmosphere/atmosphere-hash";

/** Fountains further than this (world units) throw no spray... */
export const FOUNTAIN_SPRAY_VIEW_DISTANCE = 40 as const satisfies number;
/** ...and at most this many do at once, the nearest. */
export const MAX_FOUNTAIN_SPRAY_SOURCES = 6 as const satisfies number;

export interface IFountainSource {
  /** The fountain's cell key, stable across selections. */
  readonly key: string;
  /** The middle of the fountain's cell at its floor (world units). */
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly seed: number;
}

/** A fountain block as a spray source. */
export function fountainSourceOf(block: WorldBlockDefinition): IFountainSource {
  const [x, y, z] = block.position;
  return {
    key: block.position.join(","),
    x: blockCellCenter(x),
    y,
    z: blockCellCenter(z),
    seed: atmosphereHash(x, y, z, 0x666f756e),
  };
}

/** The fountains among `blocks` within `view_distance` of `viewer`, nearest first, at most `limit`. */
export function selectFountainSources(
  blocks: Iterable<WorldBlockDefinition>,
  viewer: readonly [number, number, number],
  limit: number = MAX_FOUNTAIN_SPRAY_SOURCES,
  view_distance: number = FOUNTAIN_SPRAY_VIEW_DISTANCE,
): IFountainSource[] {
  const near: { source: IFountainSource; distance: number }[] = [];
  for (const block of blocks) {
    if (block.block_type !== "FOUNTAIN") {
      continue;
    }
    const source = fountainSourceOf(block);
    const distance: number = Math.hypot(source.x - viewer[0], source.y - viewer[1], source.z - viewer[2]);
    if (distance <= view_distance) {
      near.push({ source, distance });
    }
  }
  near.sort((a, b) => a.distance - b.distance);
  return near.slice(0, Math.max(0, limit)).map(({ source }) => source);
}

/** The fountains of the loaded chunks, each chunk filtered once. */
const fountainsOf = createPerChunkBlockFilter((block) => block.block_type === "FOUNTAIN");

/** {@link selectFountainSources} over the loaded chunks. */
export function selectLoadedFountainSources(
  block_chunks: TBlockChunks,
  viewer: readonly [number, number, number],
  limit: number = MAX_FOUNTAIN_SPRAY_SOURCES,
  view_distance: number = FOUNTAIN_SPRAY_VIEW_DISTANCE,
): IFountainSource[] {
  return selectFountainSources(fountainsOf(block_chunks), viewer, limit, view_distance);
}
