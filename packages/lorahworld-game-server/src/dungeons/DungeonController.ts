// DungeonController.ts
//
// The main thread's side of dungeons (see @lorahworld/common/Dungeons) —
// everything about them that needs the database:
//
// - Creating a dungeon world the first time someone steps through a rift
//   into it. The rift's contact carries the dungeon type and the spot in
//   front of the rift; the world is stored (a `worlds` row with dungeon
//   settings — a dark cavern, monsters that never despawn, no rifts of its
//   own, the overworld's inventory-on-death rule — plus its
//   `world_dungeons` row), and the join that follows boots it like any
//   unloaded world, which is when its monsters are posted.
// - Dropping dungeon worlds nobody can come back to, so they do not pile up:
//   a cleared dungeon once the last adventurer has left it (and the rift
//   that led there is closed with it), a dungeon whose rift closed once
//   nobody is inside, and — at boot, since rifts never outlive their world —
//   every dungeon left over from the last run.

import type { ILogger } from "@lorahworld/common/ILogger";
import type { WorldDefinition, WorldId } from "@lorahworld/common/WorldDefinition";
import {
  getDungeonTypeDefinition,
  type WorldDungeon,
} from "@lorahworld/common/Dungeons";
import type { IPortalContactDungeonEntrance } from "@lorahworld/common/GameState";
import type { ICreateDungeonWorldOpts } from "@/storage/world-storage-types";
import type { WorldManager } from "@/world/WorldManager";
import type { IWorldHandleClosedSummary } from "@/world/WorldHandle";
import { describeDungeonWorld } from "./describe-dungeon-world";

export interface IDungeonControllerOpts {
  worlds: WorldManager;
  getWorld: (world_id: WorldId) => Promise<WorldDefinition | null>;
  createDungeonWorld: (opts: ICreateDungeonWorldOpts) => Promise<WorldDefinition | null>;
  getWorldDungeon: (world_id: WorldId) => Promise<WorldDungeon | null>;
  listWorldDungeons: () => Promise<ReadonlyMap<WorldId, WorldDungeon>>;
  deleteWorldRow: (world_id: WorldId) => Promise<WorldDefinition | null>;
  logger: ILogger;
}

export interface IEnterDungeonOpts {
  dungeon_world_id: WorldId;
  /** The world the rift stands in (where the way out leads back to). */
  from_world_id: WorldId;
  entrance: IPortalContactDungeonEntrance;
}

export interface IDungeonController {
  /**
   * The dungeon world a rift leads to, created if this is the first step
   * through it; null when it could not be stored.
   */
  ensureDungeonWorld(opts: IEnterDungeonOpts): Promise<WorldDefinition | null>;
  /** Rifts closed in some world: their dungeons can no longer be reached. */
  onDungeonPortalsClosed(dungeon_world_ids: readonly WorldId[]): void;
  /** A world finished closing: drop it if it was a dungeon done with. */
  onWorldClosed(summary: IWorldHandleClosedSummary): void;
  /** Drop every dungeon world left over from the last run; how many. */
  purgeDungeonsAtBoot(): Promise<number>;
}

export class DungeonController implements IDungeonController {
  private readonly opts: IDungeonControllerOpts;
  // Dungeon worlds whose rift closed while someone was still inside: they
  // are dropped as soon as the last adventurer leaves (their way out still
  // works meanwhile — it leads back to where they came in).
  private readonly unreachable: Set<WorldId> = new Set();

  public constructor(opts: IDungeonControllerOpts) {
    this.opts = opts;
  }

  public async ensureDungeonWorld(opts: IEnterDungeonOpts): Promise<WorldDefinition | null> {
    const existing: WorldDefinition | null = await this.opts.getWorld(opts.dungeon_world_id);
    if (existing) {
      return existing;
    }
    const origin: WorldDefinition | null = await this.opts.getWorld(opts.from_world_id);
    const { world, dungeon } = describeDungeonWorld({
      dungeon_world_id: opts.dungeon_world_id,
      origin,
      from_world_id: opts.from_world_id,
      entrance: opts.entrance,
      now: Date.now(),
    });
    const created: WorldDefinition | null = await this.opts.createDungeonWorld({ world, dungeon });
    if (!created) {
      // Someone stepped through a moment earlier and created it
      return await this.opts.getWorld(opts.dungeon_world_id);
    }
    this.opts.logger.log(
      `Created dungeon world '${created.id}' (${getDungeonTypeDefinition(dungeon.dungeon_type_id).display_name}) behind a rift in world '${opts.from_world_id}'.`,
    );
    return created;
  }

  public onDungeonPortalsClosed(dungeon_world_ids: readonly WorldId[]): void {
    for (const dungeon_world_id of dungeon_world_ids) {
      if (this.opts.worlds.getWorld(dungeon_world_id)?.isActive) {
        this.unreachable.add(dungeon_world_id);
        continue;
      }
      this.dropDungeonWorld(dungeon_world_id, "its rift closed");
    }
  }

  public onWorldClosed(summary: IWorldHandleClosedSummary): void {
    if (!summary.dungeon) {
      return;
    }
    const wasUnreachable: boolean = this.unreachable.delete(summary.worldId);
    if (summary.dungeonCleared) {
      // Nobody needs the rift that led here any more either
      this.opts.worlds.closeDungeonPortal(summary.dungeon.return_world_id, summary.worldId);
      this.dropDungeonWorld(summary.worldId, "it was cleared and everyone has left");
    } else if (wasUnreachable) {
      this.dropDungeonWorld(summary.worldId, "its rift closed and everyone has left");
    }
  }

  public async purgeDungeonsAtBoot(): Promise<number> {
    const dungeons = await this.opts.listWorldDungeons();
    for (const world_id of dungeons.keys()) {
      await this.deleteDungeonWorld(world_id, "rifts do not outlive a restart");
    }
    return dungeons.size;
  }

  private dropDungeonWorld(world_id: WorldId, why: string): void {
    // Every world stopping for the server going down closes its rifts; the
    // dungeons they led to go at the next boot (rifts do not outlive a
    // restart), not now, while the storage is about to close
    if (this.opts.worlds.isShuttingDown) {
      return;
    }
    this.deleteDungeonWorld(world_id, why).catch((e: unknown): void => {
      const message: string = e instanceof Error ? e.message : String(e);
      this.opts.logger.error(`Failed to delete dungeon world '${world_id}': ${message}`);
    });
  }

  /**
   * Delete a dungeon world (and, by cascade, its terrain, blocks and
   * dungeon record) — only if it is a dungeon and nobody has joined it
   * meanwhile. Joins into it are refused while the deletion runs, exactly
   * like an admin's deletion.
   */
  private async deleteDungeonWorld(world_id: WorldId, why: string): Promise<void> {
    const { worlds } = this.opts;
    if (worlds.getWorld(world_id)?.isActive || worlds.isClosingWorld(world_id)) {
      return;
    }
    if (!(await this.opts.getWorldDungeon(world_id))) {
      return; // not a dungeon (or already gone)
    }
    await worlds.closeWorld(world_id);
    try {
      await this.opts.deleteWorldRow(world_id);
      this.opts.logger.log(`Deleted dungeon world '${world_id}': ${why}.`);
    } finally {
      worlds.releaseWorld(world_id);
    }
  }
}

export default DungeonController;
