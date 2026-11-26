// WorldDeletionController.ts
//
// Applies an admin's `deleteWorld` command. Deleting a world is four steps,
// in an order that matters:
//
//   1. kick & close — every player in the world is dropped out of it and the
//      world's worker is torn down. This is awaited to completion (including
//      the worker's queued terrain/block writes) so nothing writes to the
//      world's rows after step 2, and joins into the world are refused for
//      the whole deletion;
//   2. delete — the world row is removed, cascading to its persisted terrain
//      and blocks;
//   3. regenerate — when the deleted world was the server's *default* world
//      (the one every join lands in), it is immediately re-created from
//      scratch: fresh clock, and the currently *configured* default terrain
//      generator rather than whatever the old world was created with. This is
//      how a long-lived server swaps its default world onto a newer terrain
//      generator. The tutorial world, while the tutorial is enabled, is
//      re-created the same way (with its own fixed settings), so new
//      characters always have one to start in;
//   4. notify — only now are the kicked players told (`worldDeleted`), with a
//      destination: straight into the regenerated world when there is one,
//      back to the lobby otherwise. Notifying last means a client that
//      immediately rejoins the destination world is never refused by the
//      deletion-in-progress guard.

import type { ILogger } from "@lorahworld/common/ILogger";
import type {
  DungeonPortalsSetting,
  InventoryOnDeathSetting,
  BuildingSetting,
  MobDespawningSetting,
  MobSpawningSetting,
  PvpSetting,
  WorldDefinition,
  WorldId,
} from "@lorahworld/common/WorldDefinition";
import type { AtmosphereTypeId } from "@lorahworld/common/Atmosphere";
import type { WorldDeletedDestination } from "@lorahworld/common/SocketEvents";
import type { IEnsureWorldExistsOpts } from "@/storage/world-storage-types";
import type { WorldManager } from "@/world/WorldManager";

/** Player-facing reason sent to a deleted world's kicked players. */
export const WORLD_DELETED_KICK_REASON =
  "This world has been deleted by an admin." as const satisfies string;

/** Player-facing reason sent when a deletion failed partway through. */
export const WORLD_DELETION_FAILED_KICK_REASON =
  "This world could not be deleted cleanly." as const satisfies string;

export interface IDeleteWorldOpts {
  world: WorldId;
  /** uid of the admin running the command (for the audit log). */
  admin_uid: string;
}

export interface IWorldDeletionResult {
  deleted: WorldDefinition;
  /** How many players were kicked out of the world by the deletion. */
  kicked_players: number;
  /**
   * The freshly re-created default world, when the deleted world was the
   * server's default world; null otherwise. Kicked players are sent straight
   * into the regenerated world (rather than to the lobby) when it exists.
   */
  regenerated: WorldDefinition | null;
}

/** The `deleteWorld` command's effect, as the socket handler needs it. */
export interface IWorldDeletionController {
  /**
   * Delete the world, kicking its players out first and re-creating it from
   * scratch when it is the server's default world. Kicked players are then
   * sent into the regenerated world, or back to the lobby when the deleted
   * world is not coming back. Resolves null when no world with that id
   * exists.
   */
  deleteWorld(opts: IDeleteWorldOpts): Promise<IWorldDeletionResult | null>;
}

/** Deletes the world row (see db/queries/worlds/deleteWorld). */
export type TDeleteWorldRow = (
  world_id: WorldId,
) => Promise<WorldDefinition | null>;

/** Re-creates a world row (see db/queries/worlds/ensureWorldExists). */
export type TRecreateWorld = (
  opts: IEnsureWorldExistsOpts,
) => Promise<WorldDefinition>;

export interface IWorldDeletionControllerConfig {
  default_world_id: WorldId;
  default_terrain_generator: string;
  default_mob_spawning: MobSpawningSetting;
  default_mob_despawning: MobDespawningSetting;
  default_inventory_on_death: InventoryOnDeathSetting;
  default_ground_friction: number;
  default_air_friction: number;
  default_atmosphere: AtmosphereTypeId;
  default_dungeon_portals: DungeonPortalsSetting;
  default_building: BuildingSetting;
  default_pvp: PvpSetting;
}

export interface IWorldDeletionControllerOpts {
  worlds: WorldManager;
  /**
   * The tutorial world's row, when the tutorial is enabled: deleting the
   * tutorial world re-creates it from this. Unset (no tutorial), it is
   * deleted like any other world.
   */
  tutorial_world?: IEnsureWorldExistsOpts;
  deleteWorldRow: TDeleteWorldRow;
  recreateWorld: TRecreateWorld;
  config: IWorldDeletionControllerConfig;
  logger: ILogger;
}

export class WorldDeletionController implements IWorldDeletionController {
  private readonly opts: IWorldDeletionControllerOpts;

  public constructor(opts: IWorldDeletionControllerOpts) {
    this.opts = opts;
  }

  public async deleteWorld(
    opts: IDeleteWorldOpts,
  ): Promise<IWorldDeletionResult | null> {
    const { worlds, deleteWorldRow, recreateWorld, config, logger } = this.opts;
    const world_id: WorldId = opts.world;

    let kickedSocketIds: readonly string[] = [];
    let deleted: WorldDefinition | null = null;
    let regenerated: WorldDefinition | null = null;
    try {
      kickedSocketIds = await worlds.closeWorld(world_id);
      deleted = await deleteWorldRow(world_id);
      if (deleted) {
        logger.log(
          `Admin '${opts.admin_uid}' deleted world '${world_id}' ` +
            `(terrain generator '${deleted.terrain_generator}', ${kickedSocketIds.length} player(s) kicked).`,
        );
        if (world_id === config.default_world_id) {
          regenerated = await recreateWorld({
            id: config.default_world_id,
            name: config.default_world_id,
            terrain_generator: config.default_terrain_generator,
            mob_spawning: config.default_mob_spawning,
            mob_despawning: config.default_mob_despawning,
            movement_friction: {
              ground_friction: config.default_ground_friction,
              air_friction: config.default_air_friction,
            },
            atmosphere: config.default_atmosphere,
            inventory_on_death: config.default_inventory_on_death,
            dungeon_portals: config.default_dungeon_portals,
            building: config.default_building,
            pvp: config.default_pvp,
          });
          logger.log(
            `Regenerated default world '${regenerated.id}' from scratch with terrain generator '${regenerated.terrain_generator}'.`,
          );
        } else if (this.opts.tutorial_world && world_id === this.opts.tutorial_world.id) {
          regenerated = await recreateWorld(this.opts.tutorial_world);
          logger.log(`Regenerated the tutorial world '${regenerated.id}' from scratch.`);
        }
      }
    } catch (e: unknown) {
      // The deletion failed partway, but the world's players were already
      // kicked out of it — send them to the lobby rather than leaving them
      // frozen in a dead world. (Releasing first so they can rejoin whatever
      // is left of the world from the lobby if it still exists.)
      worlds.releaseWorld(world_id);
      worlds.notifyWorldDeleted(kickedSocketIds, {
        type: "worldDeleted",
        world: world_id,
        reason: WORLD_DELETION_FAILED_KICK_REASON,
        destination: { kind: "lobby" },
      });
      throw e;
    }

    // Reopen the world id for joins before telling the kicked players where
    // to go, so a client that follows the destination immediately is never
    // rejected.
    worlds.releaseWorld(world_id);
    if (!deleted) {
      return null;
    }
    const destination: WorldDeletedDestination = regenerated
      ? { kind: "world", world: regenerated.id }
      : { kind: "lobby" };
    worlds.notifyWorldDeleted(kickedSocketIds, {
      type: "worldDeleted",
      world: world_id,
      reason: WORLD_DELETED_KICK_REASON,
      destination,
    });

    return { deleted, kicked_players: kickedSocketIds.length, regenerated };
  }
}

export default WorldDeletionController;
