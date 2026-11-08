// DialogDefinition.ts
//
// A conversation with an NPC, as data: a tree of nodes, each something the
// NPC says (a paragraph a line) and the replies the player may pick, each
// leading to another node or ending the talk. Where a conversation begins
// depends on who is asking (`entries`, the first whose condition holds),
// and a reply may be offered only to some (`when`) and may *do* something
// once picked (`actions`): finish the player's tutorial step, hand them an
// item. The server walks the tree (it alone decides which node a player is
// on, which replies they are offered and what the actions do — see
// `GameState/simulation/npcs/`); the client only shows the node it is
// told of, reading its words from this same definition.

import type { ItemTypeId } from "@/Inventory/ItemTypeId";
import type { TutorialStepId } from "@/Tutorial/steps/TutorialStep";

/** Something about the player a node or a reply can ask after. */
export type TDialogCondition =
  /** They are in the tutorial, on one of these steps. */
  | { readonly kind: "tutorial_step"; readonly step_ids: readonly TutorialStepId[] }
  /** They carry none of this item. */
  | { readonly kind: "lacks_item"; readonly item_type_id: ItemTypeId };

/** Items handed over (topped up: only what the player lacks of each). */
export interface IDialogItemGrant {
  readonly item_type_id: ItemTypeId;
  readonly quantity: number;
}

/** What picking a reply does, besides moving the conversation on. */
export type TDialogAction =
  /**
   * Finish the player's tutorial step `step_id` — and any talk or reach
   * steps before it they have not done yet — handing out its grants and
   * moving them on (nothing while they are past it, or held up before it
   * by a step that is neither).
   */
  | { readonly kind: "finish_tutorial_step"; readonly step_id: TutorialStepId }
  /** Hand the player these items (topped up, so talking again gives nothing twice). */
  | { readonly kind: "give_items"; readonly items: readonly IDialogItemGrant[] };

/** A reply the player may pick. */
export interface IDialogChoice {
  /** What the player says. */
  readonly text: string;
  /** The node it leads to; null ends the conversation. */
  readonly next: string | null;
  /** Offered only while this holds. */
  readonly when?: TDialogCondition;
  /** Done (in order) once it is picked, before the next node is shown. */
  readonly actions?: readonly TDialogAction[];
}

/** One thing the NPC says, and the replies to it. */
export interface IDialogNode {
  /** The NPC's words, a paragraph each; `{name}` is the player's character's name. */
  readonly lines: readonly string[];
  /** At least one, and at least one offered to everyone (no `when`). */
  readonly choices: readonly IDialogChoice[];
}

/** Where a conversation may begin. */
export interface IDialogEntry {
  readonly node: string;
  /** Begins here only while this holds; the last entry has none. */
  readonly when?: TDialogCondition;
}

export interface IDialogDefinition {
  /** Tried in order: the conversation begins at the first that holds. */
  readonly entries: readonly IDialogEntry[];
  /** Node id => node. */
  readonly nodes: Readonly<Record<string, IDialogNode>>;
}

/** The most replies a node offers (the wire's choice index is below this). */
export const MAX_DIALOG_CHOICES = 6 as const satisfies number;
