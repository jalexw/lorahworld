import { z } from "zod";

/**
 * Which hand the player carries their equipped item in. Purely a client-side
 * presentation setting (the game menu's "Primary Hand" select): it mirrors
 * the first-person view model between the lower-right and lower-left of the
 * screen. The third-person character keeps its right-hand grip regardless —
 * the combat animation clips are authored for the right (weapon) arm, so a
 * left-hand grip there would swing the empty arm.
 */
export const handednessSchema = z.enum(["right", "left"]);

export type Handedness = z.infer<typeof handednessSchema>;

export const HANDEDNESS_LABELS: Record<Handedness, string> = {
  right: "Right hand",
  left: "Left hand",
};

export const DEFAULT_HANDEDNESS: Handedness = "right";
