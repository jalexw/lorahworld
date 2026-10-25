// streaming-consumers.ts
//
// Everything the client recomputes when streaming changes its terrain and
// block stores, run outside React the way the game's components and
// providers run it: the prediction's world collision, the block instance
// groups and each group's buffer layout, the campfire lights, the map's
// rifts, the bee swarms, the ambient life's picks (butterflies' flowers,
// shedding canopies, smoking campfires), the terrain regions and the region meshes that
// changed — and, once a crossing's changes are over, the overhead map the
// minimap re-rasterizes at idle time. Each `run` times every consumer and counts what it touched, so a
// sprint through a generated world shows what one chunk border crossing
// costs the main thread (see simulate-sprint-streaming.ts). Changed regions
// go to a rebuild queue, as TerrainRegionMesh's do, and `drainRegions`
// works through it a frame's budget at a time, as TerrainRenderer does.

import { DefaultChunkSize } from "@lorahworld/common/LorahworldServerConfig";
import type { TerrainDefinition } from "@lorahworld/common/Terrain";
import useTerrainStore from "@/stores/useTerrainStore";
import useBlocksStore from "@/stores/useBlocksStore";
import ClientWorldCollision from "@/game/physics/client-world-collision";
import {
  instanceGroupKey,
  type IBlockInstanceGroup,
  type InstanceGroupKey,
} from "@/game/world/blocks/block-instance-groups";
import { groupLoadedBlocksForInstancing } from "@/game/world/blocks/loaded-block-groups";
import {
  planBlockInstanceLayout,
  type IBlockInstanceLayout,
} from "@/game/world/blocks/block-instance-layout";
import { selectLoadedCampfireLights } from "@/game/world/blocks/campfire-lights";
import { mapDungeonRiftsFor } from "@/game/hud/map/draw-map-dungeon-rifts";
import { createBeeSwarmTracker } from "@/game/world/effects/bees/bee-swarm-tracker";
import { createLifeStreamingConsumers } from "@/game/world/life/life-streaming-consumers";
import {
  groupTerrainByRegion,
  sameTerrainPieces,
  terrainRegionCenter,
  type TerrainRegionKey,
} from "@/game/world/terrain/regions/terrain-regions";
import { RegionRebuildQueue } from "@/game/world/terrain/regions/region-rebuild-queue";
import { overheadTerrainRasterFor } from "@/game/hud/map/useOverheadTerrainRaster";
import { buildRegionMeshes, disposeRegionMeshes } from "@/game/world/terrain/regions/region-meshes";

/** Milliseconds a run spent per consumer. */
export type TConsumerTimes = Record<
  | "collision"
  | "blockGroups"
  | "instanceLayouts"
  | "campfires"
  | "rifts"
  | "bees"
  | "life"
  | "terrainRegions",
  number
>;

export interface IConsumerRun {
  ms: TConsumerTimes;
  chunks_indexed: number;
  terrain_indexed: number;
  /** Instances written from scratch (new segments) and moved within buffers. */
  instances_written: number;
  instances_moved: number;
  /** Groups whose buffer changed at all. */
  groups_changed: number;
  /** Regions whose pieces changed (queued for a rebuild). */
  regions_changed: number;
}

/** Working through the queued region rebuilds, frame by frame. */
export interface IRegionDrain {
  rebuilt: number;
  frames: number;
  total_ms: number;
  /** The most any one frame spent merging. */
  worst_frame_ms: number;
}

export class StreamingConsumers {
  private readonly collision = new ClientWorldCollision(DefaultChunkSize);
  private groups: IBlockInstanceGroup[] = [];
  private readonly layouts = new Map<InstanceGroupKey, IBlockInstanceLayout>();
  private readonly bees = createBeeSwarmTracker();
  private readonly life = createLifeStreamingConsumers();
  private regions = new Map<TerrainRegionKey, TerrainDefinition[]>();
  private readonly rebuilds = new RegionRebuildQueue();

  /** Recompute everything for the stores as they stand, from where the viewer is. */
  public run(viewer: readonly [number, number, number]): IConsumerRun {
    const { terrain_map } = useTerrainStore.getState();
    const { block_chunks } = useBlocksStore.getState();
    const ms = {} as TConsumerTimes;
    const time = <T>(key: keyof TConsumerTimes, fn: () => T): T => {
      const started: number = performance.now();
      const result: T = fn();
      ms[key] = performance.now() - started;
      return result;
    };
    const run: IConsumerRun = {
      ms,
      chunks_indexed: 0,
      terrain_indexed: 0,
      instances_written: 0,
      instances_moved: 0,
      groups_changed: 0,
      regions_changed: 0,
    };
    const sync = time("collision", () => this.collision.sync(terrain_map, block_chunks));
    run.chunks_indexed = sync.chunks_indexed;
    run.terrain_indexed = sync.terrain_added;
    const previous = this.groups;
    this.groups = time("blockGroups", () => groupLoadedBlocksForInstancing(block_chunks, previous));
    time("instanceLayouts", () => this.planLayouts(previous, run));
    time("campfires", () => selectLoadedCampfireLights(block_chunks, viewer));
    time("rifts", () => mapDungeonRiftsFor(block_chunks));
    time("bees", () => this.bees.update(block_chunks, ...viewer));
    time("life", () => this.life.update(block_chunks, ...viewer));
    const before = this.regions;
    this.regions = time("terrainRegions", () =>
      groupTerrainByRegion(Object.values(terrain_map), DefaultChunkSize),
    );
    for (const [key, pieces] of this.regions) {
      const was = before.get(key);
      if (!was || !sameTerrainPieces(was, pieces)) {
        run.regions_changed++;
        this.rebuilds.request(key, {
          center: terrainRegionCenter(key, DefaultChunkSize),
          rebuild: () => disposeRegionMeshes(buildRegionMeshes(this.regions.get(key) ?? pieces)),
        });
      }
    }
    return run;
  }

  /**
   * The work the game leaves for an idle moment once a crossing's burst of
   * changes is over (coalesced to one pass): re-rasterizing the overhead
   * map from the loaded terrain, as the minimap does. Returns its ms.
   */
  public idle(): number {
    const started: number = performance.now();
    overheadTerrainRasterFor(useTerrainStore.getState().terrain_map);
    return performance.now() - started;
  }

  /** Rebuild every queued region, a frame's budget at a time, nearest first. */
  public drainRegions(viewer: readonly [number, number, number]): IRegionDrain {
    const drain: IRegionDrain = { rebuilt: 0, frames: 0, total_ms: 0, worst_frame_ms: 0 };
    while (this.rebuilds.size > 0) {
      const started: number = performance.now();
      drain.rebuilt += this.rebuilds.process(viewer[0], viewer[2]);
      const ms: number = performance.now() - started;
      drain.frames++;
      drain.total_ms += ms;
      drain.worst_frame_ms = Math.max(drain.worst_frame_ms, ms);
    }
    return drain;
  }

  private planLayouts(previous: readonly IBlockInstanceGroup[], run: IConsumerRun): void {
    const unchanged = new Set<IBlockInstanceGroup>(previous);
    for (const group of this.groups) {
      if (unchanged.has(group)) {
        continue;
      }
      const key = instanceGroupKey(group);
      const plan = planBlockInstanceLayout(this.layouts.get(key) ?? null, group.segments);
      this.layouts.set(key, plan.layout);
      run.groups_changed++;
      for (const { segment } of plan.writes) {
        run.instances_written += segment.length;
      }
      for (const move of plan.moves) {
        run.instances_moved += move.count;
      }
    }
  }
}

export default StreamingConsumers;
