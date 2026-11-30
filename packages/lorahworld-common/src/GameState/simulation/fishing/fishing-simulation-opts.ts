// fishing-simulation-opts.ts
//
// What the fishing steps are handed: the dropped-item step's context (the
// state, the config, the living players and the inventory log — a catch
// that does not fit is dropped at the angler's feet), the combat log for
// the fishing tree's experience, the fishing log, and the randomness.

import type { TCombatLogEntry } from "@/Combat/CombatLogEntry";
import type { IDroppedItemSimulationOpts } from "../dropped-items";
import type { TFishingLogEntry } from "./fishing-log";

export interface IFishingSimulationOpts extends IDroppedItemSimulationOpts {
  /** Records the fishing tree's `skillsUpdated`. */
  logCombat: (entry: TCombatLogEntry) => void;
  /** Records a line's change for this tick's broadcast. */
  logFishing: (entry: TFishingLogEntry) => void;
  /** Uniform [0, 1) source for bites and catches; injectable so tests are exact. */
  random?: () => number;
}
