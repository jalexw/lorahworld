import type { PlayerStatId } from "./PlayerStatId";

/** Which part of the game a stat feeds into (groups the character sheet). */
export type PlayerStatCategory = "combat" | "body" | "magic";

export interface PlayerStatDefinition {
  readonly stat_id: PlayerStatId;
  /** Human-readable name shown on the character sheet and in the wiki. */
  readonly display_name: string;
  /** What the stat governs, in a sentence. */
  readonly description: string;
  readonly category: PlayerStatCategory;
  /**
   * The value every character starts with. The modifier formulas treat this
   * as the neutral point: a stat at its base value changes nothing, so a
   * fresh character plays exactly by the shared tuning constants.
   */
  readonly base_value: number;
}
