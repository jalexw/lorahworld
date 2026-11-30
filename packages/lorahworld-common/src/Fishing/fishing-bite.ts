// fishing-bite.ts
//
// When fish bite: the wait for a bite rolled between its bounds (the
// first after the float lands, or the next after one got away), sooner in
// the rain and for a patient angler; and how long a bite lasts for the
// angler to reel it in. Pure; the roll is injectable.

import {
  FISH_BITE_MAX_WAIT_SECONDS,
  FISH_BITE_MIN_POSSIBLE_WAIT_SECONDS,
  FISH_BITE_MIN_WAIT_SECONDS,
  FISH_BITE_RAIN_WAIT_MULTIPLIER,
  FISH_BITE_WINDOW_SECONDS,
  FISH_REBITE_MAX_WAIT_SECONDS,
  FISH_REBITE_MIN_WAIT_SECONDS,
} from "./fishing-constants";
import { NEUTRAL_FISHING_MODIFIERS, type IFishingModifiers } from "./fishing-modifiers";

export interface IFishBiteConditions {
  /** Whether this is the next bite after a fish got away (rather than the first). */
  rebite: boolean;
  /** Rain (or snow) falling on the water. */
  raining: boolean;
}

/** Seconds until the next bite. */
export function rollFishBiteWaitSeconds(
  conditions: IFishBiteConditions,
  modifiers: IFishingModifiers = NEUTRAL_FISHING_MODIFIERS,
  random: () => number = Math.random,
): number {
  const min: number = conditions.rebite ? FISH_REBITE_MIN_WAIT_SECONDS : FISH_BITE_MIN_WAIT_SECONDS;
  const max: number = conditions.rebite ? FISH_REBITE_MAX_WAIT_SECONDS : FISH_BITE_MAX_WAIT_SECONDS;
  let wait: number = min + random() * (max - min);
  if (conditions.raining) {
    wait *= FISH_BITE_RAIN_WAIT_MULTIPLIER;
  }
  wait *= modifiers.bite_wait_multiplier;
  return Math.max(FISH_BITE_MIN_POSSIBLE_WAIT_SECONDS, wait);
}

/** Seconds a bite lasts for the angler to reel the fish in. */
export function getFishBiteWindowSeconds(
  modifiers: IFishingModifiers = NEUTRAL_FISHING_MODIFIERS,
): number {
  return FISH_BITE_WINDOW_SECONDS * modifiers.bite_window_multiplier;
}
