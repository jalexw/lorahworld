// WorldTimeController.ts
//
// Applies an admin's `setTime` command. Setting a world's time is two things
// at once:
//
//   1. persistence — the override is written to the world's row, so the new
//      time survives the world worker being torn down and respawned, and
//      worlds that are not currently loaded pick it up when they next boot;
//   2. live effect — every world with a running worker is told its new clock
//      epoch, so the next tick's `timeSync` broadcast already carries it.
//
// Only the world's *effective* clock epoch changes; the world's original
// `time_epoch_ms` is left alone (see setWorldTimeOverride).

import type { ILogger } from "@lorahworld/common/ILogger";
import type { WorldDefinition, WorldId } from "@lorahworld/common/WorldDefinition";
import {
  getWorldDayLengthMs,
  resolveWorldTimeEpochMs,
  type IWorldDayLengthConfig,
} from "@lorahworld/common/WorldTime";
import type { ISetWorldTimeOverrideOpts } from "@/db/queries/worlds/setWorldTimeOverride";
import type { WorldManager } from "@/world/WorldManager";

export interface ISetWorldTimeOpts {
  daylight_cycle: number;
  /** World to set; omit (or null) to set the time in every world. */
  world?: WorldId | null;
  /** uid of the admin running the command (recorded with the override). */
  admin_uid: string;
}

/** The `setTime` command's effect, as the socket handler needs it. */
export interface IWorldTimeController {
  /**
   * Set the time of day. Returns the worlds that were actually updated —
   * empty when the requested world does not exist.
   */
  setWorldTime(opts: ISetWorldTimeOpts): Promise<readonly WorldDefinition[]>;
}

/**
 * Writes the override and returns the worlds it applied to (empty when the
 * named world does not exist) — see db/queries/worlds/setWorldTimeOverride.
 */
export type TPersistWorldTimeOverride = (
  opts: ISetWorldTimeOverrideOpts,
) => Promise<readonly WorldDefinition[]>;

export interface IWorldTimeControllerOpts {
  persist: TPersistWorldTimeOverride;
  worlds: WorldManager;
  config: IWorldDayLengthConfig;
  logger: ILogger;
}

export class WorldTimeController implements IWorldTimeController {
  private readonly opts: IWorldTimeControllerOpts;

  public constructor(opts: IWorldTimeControllerOpts) {
    this.opts = opts;
  }

  public async setWorldTime(
    opts: ISetWorldTimeOpts,
  ): Promise<readonly WorldDefinition[]> {
    const applied_at_ms: number = Date.now();
    const updated: readonly WorldDefinition[] = await this.opts.persist({
      world_id: opts.world ?? null,
      daylight_cycle: opts.daylight_cycle,
      applied_at_ms,
      applied_by_uid: opts.admin_uid,
    });

    const day_length_ms: number = getWorldDayLengthMs(this.opts.config);
    for (const world of updated) {
      const world_time_epoch_ms: number = resolveWorldTimeEpochMs({
        time_epoch_ms: world.time_epoch_ms,
        day_length_ms,
        time_override: world.time_override,
      });
      const live: boolean = this.opts.worlds.setWorldTimeEpoch(
        world.id,
        world_time_epoch_ms,
      );
      this.opts.logger.log(
        `Admin '${opts.admin_uid}' set the time in world '${world.id}' to ${world.time_override?.phase ?? opts.daylight_cycle}` +
          `${live ? "." : " (world is not loaded; it will start there when it next boots)."}`,
      );
    }

    return updated;
  }
}

export default WorldTimeController;
