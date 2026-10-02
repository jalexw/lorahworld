// WorldDungeonPortalsController.ts
//
// Applies an admin's `setDungeonPortals` command. Like `setInventoryOnDeath`
// it is two things at once:
//
//   1. persistence — the setting is written to the world's row (dungeon
//      worlds excepted: rifts never open inside one), so it survives the
//      world worker being torn down and respawned, and worlds that are not
//      currently loaded pick it up when they next boot;
//   2. live effect — every targeted world with a running worker is told the
//      new setting, which its game loop applies on the next tick: from then
//      on rifts to dungeons open near its players now and then, or never —
//      and switching it off closes the rifts standing open (see
//      GameState/simulation/dungeon/ in the common package).

import type { ILogger } from "@lorahworld/common/ILogger";
import type {
  DungeonPortalsSetting,
  WorldDefinition,
  WorldId,
} from "@lorahworld/common/WorldDefinition";
import type { ISetWorldDungeonPortalsOpts } from "@/db/queries/worlds/setWorldDungeonPortals";
import type { WorldManager } from "@/world/WorldManager";

export interface ISetWorldDungeonPortalsCommandOpts {
  dungeon_portals: DungeonPortalsSetting;
  /** World to set; omit (or null) to set every world's setting. */
  world?: WorldId | null;
  /** uid of the admin running the command (for the log). */
  admin_uid: string;
}

export interface ISetWorldDungeonPortalsResult {
  /** Every world whose row was updated — empty when the named world does not exist (or is a dungeon). */
  updated: readonly WorldDefinition[];
  /** The subset of `updated` with a running worker, where the change applied live. */
  live: readonly WorldId[];
}

/** The `setDungeonPortals` command's effect, as the socket handler needs it. */
export interface IWorldDungeonPortalsController {
  setWorldDungeonPortals(
    opts: ISetWorldDungeonPortalsCommandOpts,
  ): Promise<ISetWorldDungeonPortalsResult>;
}

/**
 * Writes the setting and returns the worlds it applied to (empty when the
 * named world does not exist or is a dungeon) — see
 * db/queries/worlds/setWorldDungeonPortals.
 */
export type TPersistWorldDungeonPortals = (
  opts: ISetWorldDungeonPortalsOpts,
) => Promise<readonly WorldDefinition[]>;

export interface IWorldDungeonPortalsControllerOpts {
  persist: TPersistWorldDungeonPortals;
  worlds: WorldManager;
  logger: ILogger;
}

export class WorldDungeonPortalsController
  implements IWorldDungeonPortalsController
{
  private readonly opts: IWorldDungeonPortalsControllerOpts;

  public constructor(opts: IWorldDungeonPortalsControllerOpts) {
    this.opts = opts;
  }

  public async setWorldDungeonPortals(
    opts: ISetWorldDungeonPortalsCommandOpts,
  ): Promise<ISetWorldDungeonPortalsResult> {
    const updated: readonly WorldDefinition[] = await this.opts.persist({
      world_id: opts.world ?? null,
      dungeon_portals: opts.dungeon_portals,
    });

    const live: WorldId[] = [];
    for (const world of updated) {
      const isLive: boolean = this.opts.worlds.setWorldDungeonPortals(
        world.id,
        world.dungeon_portals,
      );
      if (isLive) {
        live.push(world.id);
      }
      this.opts.logger.log(
        `Admin '${opts.admin_uid}' set dungeon portals in world '${world.id}' to ${world.dungeon_portals}` +
          `${isLive ? "." : " (world is not loaded; it will start that way when it next boots)."}`,
      );
    }

    return { updated, live };
  }
}

export default WorldDungeonPortalsController;
