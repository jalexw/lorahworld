// WorldDeletionController.ts
//
// Applies an admin's `deleteWorld` command. Deleting a world is three steps,
// in an order that matters:
//
//   1. kick & close — every player in the world is told why (`worldDeleted`)
//      and dropped back to the lobby, and the world's worker is torn down.
//      This is awaited to completion (including the worker's queued
//      terrain/block writes) so nothing writes to the world's rows after
//      step 2, and joins into the world are refused for the whole deletion;
//   2. delete — the world row is removed, cascading to its persisted terrain
//      and blocks;
//   3. regenerate — when the deleted world was the server's *default* world
//      (the one every join lands in), it is immediately re-created from
//      scratch: fresh clock, and the currently *configured* default terrain
//      generator rather than whatever the old world was created with. This is
//      how a long-lived server swaps its default world onto a newer terrain
//      generator.

import type { ILogger } from "@lorahworld/common/ILogger";
import type { WorldDefinition, WorldId } from "@lorahworld/common/WorldDefinition";
import type { IEnsureWorldExistsOpts } from "@/db/queries/worlds/ensureWorldExists";
import type { WorldManager } from "@/world/WorldManager";

/** Player-facing reason broadcast to a world's room as it is deleted. */
export const WORLD_DELETED_KICK_REASON =
  "This world has been deleted by an admin." as const satisfies string;

export interface IDeleteWorldOpts {
  world: WorldId;
  /** uid of the admin running the command (for the audit log). */
  admin_uid: string;
}

export interface IWorldDeletionResult {
  deleted: WorldDefinition;
  /** How many players were kicked back to the lobby by the deletion. */
  kicked_players: number;
  /**
   * The freshly re-created default world, when the deleted world was the
   * server's default world; null otherwise.
   */
  regenerated: WorldDefinition | null;
}

/** The `deleteWorld` command's effect, as the socket handler needs it. */
export interface IWorldDeletionController {
  /**
   * Delete the world, kicking its players to the lobby first and re-creating
   * it from scratch when it is the server's default world. Resolves null when
   * no world with that id exists.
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
}

export interface IWorldDeletionControllerOpts {
  worlds: WorldManager;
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
    try {
      const kicked_players: number = await worlds.closeWorld(
        world_id,
        WORLD_DELETED_KICK_REASON,
      );
      const deleted: WorldDefinition | null = await deleteWorldRow(world_id);
      if (!deleted) {
        return null;
      }
      logger.log(
        `Admin '${opts.admin_uid}' deleted world '${world_id}' ` +
          `(terrain generator '${deleted.terrain_generator}', ${kicked_players} player(s) kicked).`,
      );

      let regenerated: WorldDefinition | null = null;
      if (world_id === config.default_world_id) {
        regenerated = await recreateWorld({
          id: config.default_world_id,
          name: config.default_world_id,
          terrain_generator: config.default_terrain_generator,
        });
        logger.log(
          `Regenerated default world '${regenerated.id}' from scratch with terrain generator '${regenerated.terrain_generator}'.`,
        );
      }

      return { deleted, kicked_players, regenerated };
    } finally {
      // Whatever happened, stop refusing joins into this world id: either the
      // deletion finished (and the default world may already be re-created),
      // or it failed and the old world is still there to join.
      worlds.releaseWorld(world_id);
    }
  }
}

export default WorldDeletionController;
