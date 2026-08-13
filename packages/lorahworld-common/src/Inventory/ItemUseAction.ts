import type { SpellId } from "@/Combat/Spell";
import type { BlockType } from "@/Blocks/BlockType";

/**
 * What using an item (left click, while it is the equipped hotbar item) does.
 * Declaring it per item type keeps the client's combat controls generic: they
 * dispatch on the action, rather than knowing which items are weapons, which
 * are spell foci, and which are building blocks.
 *
 * Item types without a use action do nothing when clicked.
 */
export type ItemUseAction =
  /** Swing the item as a melee weapon. */
  | { readonly kind: "melee" }
  /** Cast the named spell (see the shared spell registry). */
  | { readonly kind: "spell"; readonly spell_id: SpellId }
  /**
   * Place a voxel block of the given type into the aimed-at lattice cell
   * (right click breaks the aimed-at block, regardless of the held item).
   */
  | { readonly kind: "place_block"; readonly block_type: BlockType };
