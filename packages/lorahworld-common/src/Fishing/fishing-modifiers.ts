// fishing-modifiers.ts
//
// What a character's skills do to their fishing — the fishing tree's
// passives, though any tree may grant these character-wide modifiers
// (`sumSkillModifiers` over every tree). Read where a cast rolls its bites
// and where a reel rolls its catch.

import { sumSkillModifiers, type PlayerSkills } from "@/SkillTrees";

/** However patient the angler, a bite takes at least this share of its wait. */
export const MIN_FISH_BITE_WAIT_MULTIPLIER = 0.4 as const satisfies number;

/** However many second-fish skills stack, the chance stays below certainty. */
export const MAX_DOUBLE_CATCH_CHANCE = 0.9 as const satisfies number;

export interface IFishingModifiers {
  /** Scales the wait for a bite (below 1: sooner). */
  bite_wait_multiplier: number;
  /** Scales how long a biting fish stays on the hook. */
  bite_window_multiplier: number;
  /** Added to the odds of lucky catches (×(1 + luck)) and taken off junk's. */
  luck: number;
  /** Chance a fish reeled in comes with a second. */
  double_catch_chance: number;
}

export const NEUTRAL_FISHING_MODIFIERS: Readonly<IFishingModifiers> = Object.freeze({
  bite_wait_multiplier: 1,
  bite_window_multiplier: 1,
  luck: 0,
  double_catch_chance: 0,
});

export function resolveFishingModifiers(skills: PlayerSkills | null | undefined): IFishingModifiers {
  if (!skills) {
    return { ...NEUTRAL_FISHING_MODIFIERS };
  }
  const totals = sumSkillModifiers(skills);
  return {
    bite_wait_multiplier: Math.max(
      MIN_FISH_BITE_WAIT_MULTIPLIER,
      1 - (totals.fishing_bite_wait ?? 0),
    ),
    bite_window_multiplier: 1 + Math.max(0, totals.fishing_bite_window ?? 0),
    luck: Math.max(0, totals.fishing_luck ?? 0),
    double_catch_chance: Math.min(
      MAX_DOUBLE_CATCH_CHANCE,
      Math.max(0, totals.double_catch_chance ?? 0),
    ),
  };
}
