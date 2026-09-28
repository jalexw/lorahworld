import type { MeleeStrikeId } from "@/Combat/MeleeStrike";
import type { SpellId } from "@/Combat/Spell";

/**
 * Something a weapon does when it is used: cast a spell (a staff) or make a
 * strike (a sword). A weapon's own ability comes from its item type (the
 * fire staff's fireball, the sword's slash); the rest are **ability
 * skills** learned in the weapon's tree and bound to the weapon in the
 * inventory (see `@/ItemAbilities`), after which the player switches
 * between them.
 */
export type SkillAbility =
  | { readonly kind: "spell"; readonly spell_id: SpellId }
  | { readonly kind: "melee_strike"; readonly strike_id: MeleeStrikeId };

/** Whether two abilities do the same thing. */
export function isSameSkillAbility(a: SkillAbility, b: SkillAbility): boolean {
  switch (a.kind) {
    case "spell":
      return b.kind === "spell" && a.spell_id === b.spell_id;
    case "melee_strike":
      return b.kind === "melee_strike" && a.strike_id === b.strike_id;
  }
}
