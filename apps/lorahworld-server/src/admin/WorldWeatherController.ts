// WorldWeatherController.ts
//
// Applies an admin's `setWeather` command. Unlike `setTime`, weather is live
// state and nothing is persisted: the command only reaches worlds with a
// running worker (an unloaded world starts in its atmosphere's initial
// weather when it next boots), and a loaded world whose atmosphere can never
// have the requested condition — a cavern asked for rain — is skipped and
// reported rather than silently ignored. The main thread decides both from
// the atmosphere each WorldHandle loaded with, so the worker's answer is
// never a surprise and no round trip is needed.

import type { ILogger } from "@lorahworld/common/ILogger";
import type { WeatherCondition } from "@lorahworld/common/Atmosphere";
import type { WorldId } from "@lorahworld/common/WorldDefinition";
import type { WorldManager } from "@/world/WorldManager";

export interface ISetWorldWeatherOpts {
  weather: WeatherCondition;
  /** World to set; omit (or null) to set the weather in every loaded world. */
  world?: WorldId | null;
  /** uid of the admin running the command (for the log). */
  admin_uid: string;
}

export interface ISetWorldWeatherResult {
  /** Loaded worlds whose weather was switched. */
  applied: readonly WorldId[];
  /** Loaded worlds skipped because their atmosphere cannot have the condition. */
  unsupported: readonly WorldId[];
  /** The named world exists in memory but has no running worker (or is unknown). */
  not_loaded: readonly WorldId[];
}

/** The `setWeather` command's effect, as the socket handler needs it. */
export interface IWorldWeatherController {
  setWorldWeather(opts: ISetWorldWeatherOpts): ISetWorldWeatherResult;
}

export interface IWorldWeatherControllerOpts {
  worlds: WorldManager;
  logger: ILogger;
}

export class WorldWeatherController implements IWorldWeatherController {
  private readonly opts: IWorldWeatherControllerOpts;

  public constructor(opts: IWorldWeatherControllerOpts) {
    this.opts = opts;
  }

  public setWorldWeather(opts: ISetWorldWeatherOpts): ISetWorldWeatherResult {
    const { worlds, logger } = this.opts;
    const targets: readonly WorldId[] = opts.world
      ? [opts.world]
      : worlds.listLoadedWorldIds();

    const applied: WorldId[] = [];
    const unsupported: WorldId[] = [];
    const not_loaded: WorldId[] = [];
    for (const world_id of targets) {
      const outcome = worlds.setWorldWeather(world_id, opts.weather);
      switch (outcome) {
        case "applied":
          applied.push(world_id);
          break;
        case "unsupported":
          unsupported.push(world_id);
          break;
        case "not_loaded":
          not_loaded.push(world_id);
          break;
      }
    }

    if (applied.length > 0) {
      logger.log(
        `Admin '${opts.admin_uid}' set the weather to ${opts.weather} in ${applied.join(", ")}` +
          (unsupported.length > 0
            ? ` (skipped ${unsupported.join(", ")}: atmosphere cannot have that weather).`
            : "."),
      );
    }
    return { applied, unsupported, not_loaded };
  }
}

export default WorldWeatherController;
