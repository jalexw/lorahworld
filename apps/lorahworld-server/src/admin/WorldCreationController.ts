// WorldCreationController.ts
//
// Applies an admin's `createWorld` command (the admin worlds page's "Create
// world" dialog): store a brand new world row with the terrain generator and
// settings the admin chose. Nothing else happens — no worker starts until a
// player joins the world, which then boots from the stored row like any
// other unloaded world.
//
// The request's shape was validated by the socket handler; what is checked
// here is what needs the registry, the world manager or the database:
//
//   1. the terrain generator is registered (a world generator or a test
//      world fixture) — the id schema alone accepts any short id;
//   2. the id is not the tutorial world's — reserved whether or not the
//      tutorial is enabled (it is the server's own, and players are never
//      sent into it);
//   3. the id is not mid-deletion — a deletion reopens its id for joins only
//      once it has finished, and re-creating the default world at its end
//      would otherwise pick up (or trample) a row made in between;
//   4. the id and the name are not taken (both are unique) — the insert
//      itself decides, so two admins racing to create the same world cannot
//      both succeed.

import type { ILogger } from "@lorahworld/common/ILogger";
import type {
  CreateWorldRequest,
  CreateWorldResponse,
} from "@lorahworld/common/SocketEvents";
import type { WorldDefinition } from "@lorahworld/common/WorldDefinition";
import { isKnownTerrainGeneratorId } from "@lorahworld/common/ChunkTerrainGenerator";
import { TUTORIAL_WORLD_ID, isTutorialWorldId } from "@lorahworld/common/Tutorial";
import type { TCreateWorldResult } from "@/db/queries/worlds/createWorld";
import type { WorldManager } from "@/world/WorldManager";

export interface ICreateWorldOpts {
  request: CreateWorldRequest;
  /** uid of the admin running the command (for the audit log). */
  admin_uid: string;
}

/** The `createWorld` command's effect, as the socket handler needs it. */
export interface IWorldCreationController {
  /** Store the new world, or refuse with a reason the admin can read. */
  createWorld(opts: ICreateWorldOpts): Promise<CreateWorldResponse>;
}

/**
 * Inserts a world row (see db/queries/worlds/createWorld): the stored
 * definition, or which of its unique fields (id, name) was already taken.
 */
export type TInsertWorld = (
  world: WorldDefinition,
) => Promise<TCreateWorldResult>;

export interface IWorldCreationControllerOpts {
  worlds: Pick<WorldManager, "isClosingWorld">;
  insertWorld: TInsertWorld;
  logger: ILogger;
  /** Wall clock for the new world's time epoch (injectable for tests). */
  now?: () => number;
}

export class WorldCreationController implements IWorldCreationController {
  private readonly opts: IWorldCreationControllerOpts;

  public constructor(opts: IWorldCreationControllerOpts) {
    this.opts = opts;
  }

  public async createWorld(
    opts: ICreateWorldOpts,
  ): Promise<CreateWorldResponse> {
    const { worlds, insertWorld, logger } = this.opts;
    const { request } = opts;
    if (!isKnownTerrainGeneratorId(request.terrain_generator)) {
      return {
        ok: false,
        reason: `Unknown terrain generator '${request.terrain_generator}'.`,
      };
    }
    if (isTutorialWorldId(request.id)) {
      return {
        ok: false,
        reason: `The world id '${TUTORIAL_WORLD_ID}' is reserved for the tutorial world.`,
      };
    }
    if (worlds.isClosingWorld(request.id)) {
      return {
        ok: false,
        reason: `World '${request.id}' is being deleted; try again once the deletion has finished.`,
      };
    }

    const result: TCreateWorldResult = await insertWorld({
      type: "world-definition",
      ...request,
      // A world's clock starts at its creation.
      time_epoch_ms: (this.opts.now ?? Date.now)(),
      time_override: null,
    });
    if ("taken" in result) {
      return {
        ok: false,
        reason:
          result.taken === "id"
            ? `A world with id '${request.id}' already exists.`
            : `A world named '${request.name}' already exists.`,
      };
    }
    const created: WorldDefinition = result.created;
    logger.log(
      `Admin '${opts.admin_uid}' created world '${created.id}' ` +
        `(terrain generator '${created.terrain_generator}', atmosphere '${created.atmosphere}', mobs '${created.mob_spawning}').`,
    );
    return { ok: true, world: created };
  }
}

export default WorldCreationController;
