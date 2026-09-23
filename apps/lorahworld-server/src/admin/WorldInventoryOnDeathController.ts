// WorldInventoryOnDeathController.ts
//
// Applies an admin's `setInventoryOnDeath` command. Like `setMobSpawning`
// it is two things at once:
//
//   1. persistence — the rule is written to the world's row, so it survives
//      the world worker being torn down and respawned, and worlds that are
//      not currently loaded pick it up when they next boot;
//   2. live effect — every targeted world with a running worker is told the
//      new rule, which its game loop applies on the next tick: from then on
//      a killed player keeps everything, drops everything, or drops their
//      resources and keeps their gear (see GameState/simulation/
//      apply-death-drops.ts in the common package).

import type { ILogger } from "@lorahworld/common/ILogger";
import type {
  InventoryOnDeathSetting,
  WorldDefinition,
  WorldId,
} from "@lorahworld/common/WorldDefinition";
import type { ISetWorldInventoryOnDeathOpts } from "@/db/queries/worlds/setWorldInventoryOnDeath";
import type { WorldManager } from "@/world/WorldManager";

export interface ISetWorldInventoryOnDeathCommandOpts {
  inventory_on_death: InventoryOnDeathSetting;
  /** World to set; omit (or null) to set every world's rule. */
  world?: WorldId | null;
  /** uid of the admin running the command (for the log). */
  admin_uid: string;
}

export interface ISetWorldInventoryOnDeathResult {
  /** Every world whose row was updated — empty when the named world does not exist. */
  updated: readonly WorldDefinition[];
  /** The subset of `updated` with a running worker, where the change applied live. */
  live: readonly WorldId[];
}

/** The `setInventoryOnDeath` command's effect, as the socket handler needs it. */
export interface IWorldInventoryOnDeathController {
  setWorldInventoryOnDeath(
    opts: ISetWorldInventoryOnDeathCommandOpts,
  ): Promise<ISetWorldInventoryOnDeathResult>;
}

/**
 * Writes the rule and returns the worlds it applied to (empty when the named
 * world does not exist) — see db/queries/worlds/setWorldInventoryOnDeath.
 */
export type TPersistWorldInventoryOnDeath = (
  opts: ISetWorldInventoryOnDeathOpts,
) => Promise<readonly WorldDefinition[]>;

export interface IWorldInventoryOnDeathControllerOpts {
  persist: TPersistWorldInventoryOnDeath;
  worlds: WorldManager;
  logger: ILogger;
}

export class WorldInventoryOnDeathController
  implements IWorldInventoryOnDeathController
{
  private readonly opts: IWorldInventoryOnDeathControllerOpts;

  public constructor(opts: IWorldInventoryOnDeathControllerOpts) {
    this.opts = opts;
  }

  public async setWorldInventoryOnDeath(
    opts: ISetWorldInventoryOnDeathCommandOpts,
  ): Promise<ISetWorldInventoryOnDeathResult> {
    const updated: readonly WorldDefinition[] = await this.opts.persist({
      world_id: opts.world ?? null,
      inventory_on_death: opts.inventory_on_death,
    });

    const live: WorldId[] = [];
    for (const world of updated) {
      const isLive: boolean = this.opts.worlds.setWorldInventoryOnDeath(
        world.id,
        world.inventory_on_death,
      );
      if (isLive) {
        live.push(world.id);
      }
      this.opts.logger.log(
        `Admin '${opts.admin_uid}' set inventory on death in world '${world.id}' to ${world.inventory_on_death}` +
          `${isLive ? "." : " (world is not loaded; it will start that way when it next boots)."}`,
      );
    }

    return { updated, live };
  }
}

export default WorldInventoryOnDeathController;
