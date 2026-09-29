// WorldMobSpawningController.ts
//
// Applies an admin's `setMobSpawning` command. Like `setTime` it is two
// things at once:
//
//   1. persistence — the setting is written to the world's row, so it
//      survives the world worker being torn down and respawned, and worlds
//      that are not currently loaded pick it up when they next boot;
//   2. live effect — every targeted world with a running worker is told the
//      new setting, which its game loop applies on the next tick: a world
//      turned `peaceful` stops spawning monsters *and* clears the ones
//      already in it (its animals stay), a world turned `no-mobs` does the
//      same for every mob (see GameState/simulation/apply-set-mob-spawning.ts
//      in the common package), and a world turned `standard` starts its
//      spawn interval fresh.

import type { ILogger } from "@lorahworld/common/ILogger";
import type {
  MobSpawningSetting,
  WorldDefinition,
  WorldId,
} from "@lorahworld/common/WorldDefinition";
import type { ISetWorldMobSpawningOpts } from "@/db/queries/worlds/setWorldMobSpawning";
import type { WorldManager } from "@/world/WorldManager";

export interface ISetWorldMobSpawningCommandOpts {
  mob_spawning: MobSpawningSetting;
  /** World to set; omit (or null) to set every world's mob spawning. */
  world?: WorldId | null;
  /** uid of the admin running the command (for the log). */
  admin_uid: string;
}

export interface ISetWorldMobSpawningResult {
  /** Every world whose row was updated — empty when the named world does not exist. */
  updated: readonly WorldDefinition[];
  /** The subset of `updated` with a running worker, where the change applied live. */
  live: readonly WorldId[];
}

/** The `setMobSpawning` command's effect, as the socket handler needs it. */
export interface IWorldMobSpawningController {
  setWorldMobSpawning(
    opts: ISetWorldMobSpawningCommandOpts,
  ): Promise<ISetWorldMobSpawningResult>;
}

/**
 * Writes the setting and returns the worlds it applied to (empty when the
 * named world does not exist) — see db/queries/worlds/setWorldMobSpawning.
 */
export type TPersistWorldMobSpawning = (
  opts: ISetWorldMobSpawningOpts,
) => Promise<readonly WorldDefinition[]>;

export interface IWorldMobSpawningControllerOpts {
  persist: TPersistWorldMobSpawning;
  worlds: WorldManager;
  logger: ILogger;
}

export class WorldMobSpawningController implements IWorldMobSpawningController {
  private readonly opts: IWorldMobSpawningControllerOpts;

  public constructor(opts: IWorldMobSpawningControllerOpts) {
    this.opts = opts;
  }

  public async setWorldMobSpawning(
    opts: ISetWorldMobSpawningCommandOpts,
  ): Promise<ISetWorldMobSpawningResult> {
    const updated: readonly WorldDefinition[] = await this.opts.persist({
      world_id: opts.world ?? null,
      mob_spawning: opts.mob_spawning,
    });

    const live: WorldId[] = [];
    for (const world of updated) {
      const isLive: boolean = this.opts.worlds.setWorldMobSpawning(
        world.id,
        world.mob_spawning,
      );
      if (isLive) {
        live.push(world.id);
      }
      this.opts.logger.log(
        `Admin '${opts.admin_uid}' set mob spawning in world '${world.id}' to ${world.mob_spawning}` +
          `${isLive ? "." : " (world is not loaded; it will start that way when it next boots)."}`,
      );
    }

    return { updated, live };
  }
}

export default WorldMobSpawningController;
