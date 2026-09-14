import type { z as zod } from "zod";

/**
 * Reference to a damageable entity — either a player (by uid) or a mob (by
 * mob instance id). Used in combat log entries, the entityDamaged /
 * entityHealed wire events, and as the owner of a projectile (a player's
 * spell or a mob's ranged attack).
 */
export type TCombatEntityRef =
  | { kind: "player"; uid: string }
  | { kind: "mob"; mob_id: string };

export function createCombatEntityRefSchema(z: typeof zod) {
  return z.discriminatedUnion("kind", [
    z
      .object({
        kind: z.literal("player"),
        uid: z.string().uuid(),
      })
      .strict(),
    z
      .object({
        kind: z.literal("mob"),
        mob_id: z.string().uuid(),
      })
      .strict(),
  ]);
}

/** Whether two entity refs name the same entity. */
export function isSameCombatEntity(
  a: TCombatEntityRef,
  b: TCombatEntityRef,
): boolean {
  if (a.kind === "player") {
    return b.kind === "player" && a.uid === b.uid;
  }
  return b.kind === "mob" && a.mob_id === b.mob_id;
}
