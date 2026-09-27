/**
 * The rig styles a character can be built on — sets of body proportions the
 * one character rig is drawn with. `classic` is the original rig; the
 * others are progressively cuter, chibi-style builds (bigger head, shorter
 * limbs, narrower shoulders). A style is part of a character's appearance,
 * so a player picks theirs in the character editor and every measurement
 * the game takes off the body (where casts leave, the eye level, the
 * hitbox) follows it — see `character-metrics.ts`.
 *
 * Ids are persisted in saved characters, so never rename or remove one.
 */
export const rigStyleIds = [
  "classic",
  "petite",
  "chibi",
  "plush",
] as const satisfies readonly string[];

export type RigStyleId = (typeof rigStyleIds)[number];

export function isRigStyleId(value: unknown): value is RigStyleId {
  return (
    typeof value === "string" && (rigStyleIds as readonly string[]).includes(value)
  );
}

/** The rig every appearance without a `rigStyle` is drawn on. */
export const DEFAULT_RIG_STYLE_ID = "classic" as const satisfies RigStyleId;
