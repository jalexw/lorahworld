import type { SpellId } from "@/Combat/Spell";
import type { BlockType } from "@/Blocks/BlockType";
import type { BowId } from "@/Archery/BowDefinition";
import type { MeleeStrikeId } from "@/Combat/MeleeStrike";
import type { PotionId } from "@/Potions/PotionId";

/**
 * What using the equipped hotbar item does. Declaring it per item type keeps
 * the client's combat controls generic: they dispatch on the action, rather
 * than knowing which items are weapons, which are spell foci, and which are
 * building blocks.
 *
 * Click mapping follows the Minecraft convention — left click is the
 * "attack" hand (melee swings, spell casts, drawing a bow, and mining the aimed-at block
 * while a block item or food is held), right click is the "use" hand
 * (placing the held block item, eating the held food, drinking the held
 * potion, casting a spell focus's secondary spell, tilling with a hoe,
 * sowing seeds). Right click
 * on a ripe crop or a full bee hive harvests it whatever is held (see
 * `@/Farming`).
 *
 * Item types without a use action do nothing when clicked.
 */
export type ItemUseAction =
  /**
   * Swing the item as a melee weapon (left click): the named strike (see
   * the shared strike registry), or a plain `swing` when omitted. A weapon
   * with `ability_slots` can be switched to a bound technique instead.
   */
  | { readonly kind: "melee"; readonly strike_id?: MeleeStrikeId }
  /**
   * Cast the named spell (left click; see the shared spell registry). A
   * focus may carry a second spell for right click — the "use" hand — which
   * is where a self-cast (a mend) belongs, so one staff can both send
   * healing out along the aim and turn it on its bearer.
   */
  | {
      readonly kind: "spell";
      readonly spell_id: SpellId;
      /** Cast on right click, if the focus has a second spell. */
      readonly secondary_spell_id?: SpellId;
    }
  /**
   * A buildable block: right click places a voxel block of the given type
   * into the aimed-at lattice cell, left click breaks (mines) the aimed-at
   * block.
   */
  | { readonly kind: "place_block"; readonly block_type: BlockType }
  /**
   * Food: right click eats one from the stack, which starts (or tops up) a
   * health regeneration effect restoring `heal_amount` health spread evenly
   * over `heal_duration_seconds`. Left click mines, like any non-weapon.
   */
  | {
      readonly kind: "consume";
      readonly heal_amount: number;
      readonly heal_duration_seconds: number;
    }
  /**
   * Clothing or armour (the item type's `wearable` says where): right click
   * wears it, swapping out whatever was in that equipment slot. Left click
   * mines, like any non-weapon.
   */
  | { readonly kind: "equip" }
  /**
   * A bow (see the shared bow registry, `@/Archery`): hold left click to
   * draw, let go to loose an arrow along the aim. Each shot takes one of
   * the bow's ammo out of the inventory; with none, the bow cannot be
   * drawn. A bow never mines.
   */
  | { readonly kind: "bow"; readonly bow_id: BowId }
  /**
   * A hoe: right click tills the aimed-at ground — a flat patch of grass or
   * dirt, or the top of a dirt block — into tilled soil that seeds can be
   * sown on (see `@/Farming`). Left click mines, like any non-weapon.
   */
  | { readonly kind: "till" }
  /**
   * Seeds: right click sows one on the aimed-at tilled soil, which becomes
   * the named crop at its first growth stage (the crop's farming definition
   * says which soil it takes). Left click mines, like any non-weapon.
   */
  | { readonly kind: "plant"; readonly block_type: BlockType }
  /**
   * A grimoire: right click opens the skills dialog on the spell it teaches
   * (the skill that names it as its `grimoire`, see `@/SkillTrees`). It is
   * never used up — carrying it is what lets that skill be learned. Left
   * click mines, like any non-weapon.
   */
  | { readonly kind: "study" }
  /**
   * A potion (see the shared potion registry, `@/Potions`): right click
   * drinks one from the stack, laying the potion's status effects on the
   * drinker and restoring its health and mana. A draught that would do
   * nothing (healing at full health) is kept. Left click mines, like any
   * non-weapon.
   */
  | { readonly kind: "drink"; readonly potion_id: PotionId }
  /**
   * Shears: right click on a woolly animal within reach (a sheep — any mob
   * type with a `fleece`, see `@/Combat/mob-fleece.ts`) shears it, its
   * wool popping out beside it; the fleece grows back over a few minutes.
   * Left click mines, like any non-weapon (the shears' `mining_speed`
   * clips foliage quickly).
   */
  | { readonly kind: "shear" }
  /**
   * A fishing rod: right click on open water within reach casts the line
   * (see `@/Fishing`); right click again reels it in — landing whatever
   * is biting, if a fish is. Left click mines, like any non-weapon.
   */
  | { readonly kind: "fish" };
