/**
 * The rig styles a character can be built on — sets of body proportions the
 * one character rig is drawn with. `classic` is the original rig; `petite`
 * is a softer build (bigger head, shorter limbs, narrower shoulders). A style is part of a character's appearance, so a
 * player picks theirs in the character editor and every measurement the
 * game takes off the body (where casts leave, the eye level, the hitbox)
 * follows it — see `character-metrics.ts`.
 *
 * Ids are persisted in saved characters, so never rename one; a style that
 * is retired moves to {@link RETIRED_RIG_STYLE_IDS} instead of vanishing.
 */
export const rigStyleIds = ["classic", "petite"] as const satisfies readonly string[];

export type RigStyleId = (typeof rigStyleIds)[number];

export function isRigStyleId(value: unknown): value is RigStyleId {
  return (
    typeof value === "string" && (rigStyleIds as readonly string[]).includes(value)
  );
}

/**
 * Rig styles that no longer exist, each with the style a saved character
 * built on it is now drawn on. The appearance schema accepts these ids and
 * rewrites them, so a character saved on a retired build still loads (and
 * is saved back on its replacement). `plush` was an extra-chibi toy build
 * whose head was far too big, and `chibi` a big-headed, stubby-limbed
 * build that was retired after it; `petite` is the nearest build left.
 */
export const RETIRED_RIG_STYLE_IDS: Readonly<Record<string, RigStyleId>> = {
  plush: "petite",
  chibi: "petite",
};

/**
 * A live rig style id for any id a saved appearance may carry: itself when
 * it is current, its replacement when it was retired, otherwise undefined.
 */
export function migrateRigStyleId(value: unknown): RigStyleId | undefined {
  if (isRigStyleId(value)) {
    return value;
  }
  if (typeof value === "string" && Object.hasOwn(RETIRED_RIG_STYLE_IDS, value)) {
    return RETIRED_RIG_STYLE_IDS[value];
  }
  return undefined;
}

/** The rig every appearance without a `rigStyle` is drawn on. */
export const DEFAULT_RIG_STYLE_ID = "classic" as const satisfies RigStyleId;
