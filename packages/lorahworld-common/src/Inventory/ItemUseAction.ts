import type { SpellId } from "@/Combat/Spell";

/**
 * What using an item (left click, while it is the equipped hotbar item) does.
 * Declaring it per item type keeps the client's combat controls generic: they
 * dispatch on the action, rather than knowing which items are weapons and
 * which are spell foci.
 *
 * Item types without a use action do nothing when clicked.
 */
export type ItemUseAction =
  /** Swing the item as a melee weapon. */
  | { readonly kind: "melee" }
  /** Cast the named spell (see the shared spell registry). */
  | { readonly kind: "spell"; readonly spell_id: SpellId };
