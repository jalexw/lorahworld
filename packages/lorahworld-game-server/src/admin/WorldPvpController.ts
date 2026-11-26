// WorldPvpController.ts
//
// Applies an admin's `setPvp` command. Like `setInventoryOnDeath` it is two
// things at once:
//
//   1. persistence — the setting is written to the world's row, so it
//      survives the world worker being torn down and respawned, and worlds
//      that are not currently loaded pick it up when they next boot;
//   2. live effect — every targeted world with a running worker is told the
//      new setting, which its game loop applies on the next tick: from then
//      on players' strikes and damaging projectiles wound each other, or
//      pass through each other (see GameState/simulation/apply-set-pvp.ts
//      in the common package).

import type { ILogger } from "@lorahworld/common/ILogger";
import type {
  PvpSetting,
  WorldDefinition,
  WorldId,
} from "@lorahworld/common/WorldDefinition";
import type { ISetWorldPvpOpts } from "@/storage/world-storage-types";
import type { WorldManager } from "@/world/WorldManager";

export interface ISetWorldPvpCommandOpts {
  pvp: PvpSetting;
  /** World to set; omit (or null) to set every world's. */
  world?: WorldId | null;
  /** uid of the admin running the command (for the log). */
  admin_uid: string;
}

export interface ISetWorldPvpResult {
  /** Every world whose row was updated — empty when the named world does not exist. */
  updated: readonly WorldDefinition[];
  /** The subset of `updated` with a running worker, where the change applied live. */
  live: readonly WorldId[];
}

/** The `setPvp` command's effect, as the socket handler needs it. */
export interface IWorldPvpController {
  setWorldPvp(opts: ISetWorldPvpCommandOpts): Promise<ISetWorldPvpResult>;
}

/**
 * Writes the setting and returns the worlds it applied to (empty when the
 * named world does not exist) — see db/queries/worlds/setWorldPvp in the
 * server app, or the in-memory storage's twin.
 */
export type TPersistWorldPvp = (
  opts: ISetWorldPvpOpts,
) => Promise<readonly WorldDefinition[]>;

export interface IWorldPvpControllerOpts {
  persist: TPersistWorldPvp;
  worlds: WorldManager;
  logger: ILogger;
}

export class WorldPvpController implements IWorldPvpController {
  private readonly opts: IWorldPvpControllerOpts;

  public constructor(opts: IWorldPvpControllerOpts) {
    this.opts = opts;
  }

  public async setWorldPvp(opts: ISetWorldPvpCommandOpts): Promise<ISetWorldPvpResult> {
    const updated: readonly WorldDefinition[] = await this.opts.persist({
      world_id: opts.world ?? null,
      pvp: opts.pvp,
    });

    const live: WorldId[] = [];
    for (const world of updated) {
      const isLive: boolean = this.opts.worlds.setWorldPvp(world.id, world.pvp);
      if (isLive) {
        live.push(world.id);
      }
      this.opts.logger.log(
        `Admin '${opts.admin_uid}' set PvP in world '${world.id}' to ${world.pvp}` +
          `${isLive ? "." : " (world is not loaded; it will start that way when it next boots)."}`,
      );
    }

    return { updated, live };
  }
}

export default WorldPvpController;
