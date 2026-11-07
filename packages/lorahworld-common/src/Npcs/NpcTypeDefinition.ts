// NpcTypeDefinition.ts
//
// One kind of NPC, as data: who they are (name and title, for the name tag
// over their head and the dialog's heading), how they look — the player
// character rig, dressed through the same appearance and equipment a
// player's is, holding an item from the same held-item models — and what
// they say (their dialog tree). Adding an NPC is a file in `npc-types/`,
// its dialog in `dialogs/`, an id and a place in the registry; putting one
// in a world is an NPC state in its game state (the tutorial vale posts
// its own, see `@/Tutorial`).

import type { PlayerAppearanceDefinition } from "@/player/player-appearance-definition";
import type { EquipmentLoadout } from "@/Equipment/EquipmentLoadout";
import type { ItemTypeId } from "@/Inventory/ItemTypeId";
import type { IDialogDefinition } from "./dialog/DialogDefinition";
import type { NpcTypeId } from "./NpcTypeId";

export interface INpcTypeDefinition {
  readonly npc_type_id: NpcTypeId;
  /** "Elder Maren". */
  readonly display_name: string;
  /** "Elder of Hollowmere": under their name. */
  readonly title: string;
  /** A line about them, for the wiki. */
  readonly description: string;
  readonly appearance: PlayerAppearanceDefinition;
  readonly equipment: EquipmentLoadout;
  /** What they hold in their hand, if anything. */
  readonly held_item_type_id?: ItemTypeId;
  readonly dialog: IDialogDefinition;
}
