// WorldBuildingController.ts
//
// Applies an admin's `setBuilding` command. Like `setMobSpawning` it is
// two things at once:
//
//   1. persistence — the setting is written to the world's row (every
//      world's but the dungeons' when none is named), so it survives the
//      world worker being torn down and respawned, and worlds that are not
//      currently loaded pick it up when they next boot;
//   2. live effect — every targeted world with a running worker is told the
//      new setting, which its game loop applies on the next tick: from then
//      on players may (or may not) place, break, till and sow there, and
//      the next timeSync tells their clients (see GameState/simulation/
//      apply-set-building.ts in the common package).

import type { ILogger } from "@lorahworld/common/ILogger";
import type {
  BuildingSetting,
  WorldDefinition,
  WorldId,
} from "@lorahworld/common/WorldDefinition";
import type { ISetWorldBuildingOpts } from "@/db/queries/worlds/setWorldBuilding";
import type { WorldManager } from "@/world/WorldManager";

export interface ISetWorldBuildingCommandOpts {
  building: BuildingSetting;
  /** World to set; omit (or null) to set every world's but the dungeons'. */
  world?: WorldId | null;
  /** uid of the admin running the command (for the log). */
  admin_uid: string;
}

export interface ISetWorldBuildingResult {
  /** Every world whose row was updated — empty when the named world does not exist. */
  updated: readonly WorldDefinition[];
  /** The subset of `updated` with a running worker, where the change applied live. */
  live: readonly WorldId[];
}

/** The `setBuilding` command's effect, as the socket handler needs it. */
export interface IWorldBuildingController {
  setWorldBuilding(
    opts: ISetWorldBuildingCommandOpts,
  ): Promise<ISetWorldBuildingResult>;
}

/**
 * Writes the setting and returns the worlds it applied to (empty when the
 * named world does not exist) — see db/queries/worlds/setWorldBuilding.
 */
export type TPersistWorldBuilding = (
  opts: ISetWorldBuildingOpts,
) => Promise<readonly WorldDefinition[]>;

export interface IWorldBuildingControllerOpts {
  persist: TPersistWorldBuilding;
  worlds: WorldManager;
  logger: ILogger;
}

export class WorldBuildingController
  implements IWorldBuildingController
{
  private readonly opts: IWorldBuildingControllerOpts;

  public constructor(opts: IWorldBuildingControllerOpts) {
    this.opts = opts;
  }

  public async setWorldBuilding(
    opts: ISetWorldBuildingCommandOpts,
  ): Promise<ISetWorldBuildingResult> {
    const updated: readonly WorldDefinition[] = await this.opts.persist({
      world_id: opts.world ?? null,
      building: opts.building,
    });

    const live: WorldId[] = [];
    for (const world of updated) {
      const isLive: boolean = this.opts.worlds.setWorldBuilding(
        world.id,
        world.building,
      );
      if (isLive) {
        live.push(world.id);
      }
      this.opts.logger.log(
        `Admin '${opts.admin_uid}' set building in world '${world.id}' to ${world.building}` +
          `${isLive ? "." : " (world is not loaded; it will start that way when it next boots)."}`,
      );
    }

    return { updated, live };
  }
}

export default WorldBuildingController;
