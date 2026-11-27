// TutorialStep.ts
//
// The tutorial's steps, as data: what each asks of a new character, how
// the HUD words it for a keyboard, a touch screen and a gamepad, what
// finishes it and what (if anything) they are handed once it is done. The
// steps run in the order of `TUTORIAL_STEPS` (`registry.ts`), each
// following the stretch of the vale before it — and the story told along
// it, of the Demon King the new character is sent out to conquer; the
// simulation (`GameState/simulation/tutorial/`) keeps each player's place,
// and the HUD's tutorial panel reads the step to show. Adding a step is a
// file here, an id below and a place in the registry's order — and, for a
// `reach` step, an area on the map; for a `talk` step, a reply in that
// NPC's dialog that finishes it (`@/Npcs`).

import type { MobTypeId } from "@/Combat/MobType";
import type { NpcTypeId } from "@/Npcs/NpcTypeId";
import type { ItemTypeId } from "@/Inventory/ItemTypeId";
import type { TutorialAreaId } from "../tutorial-areas";

export const tutorialStepIds = [
  "wake",
  "elder",
  "jump",
  "arm",
  "fight",
  "seer",
  "rift",
] as const satisfies readonly string[];

export type TutorialStepId = (typeof tutorialStepIds)[number];

export function isTutorialStepId(value: unknown): value is TutorialStepId {
  return typeof value === "string" && (tutorialStepIds as readonly string[]).includes(value);
}

/**
 * Steps that are gone, and the step a character saved on one resumes at
 * (a save names its step: see `TutorialProgress.ts`).
 */
export const RETIRED_TUTORIAL_STEP_IDS: Readonly<Record<string, TutorialStepId>> = {
  // Walking into the village square became talking to the Elder there
  walk: "elder",
};

/** What finishes a step. */
export type TTutorialStepGoal =
  /** Standing anywhere in one of the vale's areas. */
  | { readonly kind: "reach"; readonly area: TutorialAreaId }
  /** Landing the blow that knocks down this many of a mob. */
  | { readonly kind: "defeat"; readonly mob_type_id: MobTypeId; readonly count: number }
  /**
   * Talking an NPC through to the reply that finishes the step (a dialog
   * action, `finish_tutorial_step` — see `@/Npcs`). The HUD marks them.
   */
  | { readonly kind: "talk"; readonly npc_type_id: NpcTypeId }
  /**
   * Stepping through the rift out of the tutorial — done by the server,
   * which takes the character into the world and leaves the tutorial
   * behind for good.
   */
  | { readonly kind: "rift" };

/**
 * The actions a step's controller wording names as `{token}`s — the
 * client puts in the button bound to each, as printed on the player's own
 * pad ("A", "Cross"), so the text never hard-codes one maker's buttons.
 */
export const TUTORIAL_GAMEPAD_TOKENS = [
  "jump",
  "crouch",
  "sprint",
  "attack",
  "use",
  "confirm",
  "inventory",
  "hotbar",
] as const satisfies readonly string[];

export type TutorialGamepadToken = (typeof TUTORIAL_GAMEPAD_TOKENS)[number];

/** One line of a step's directions, worded for each way of playing. */
export interface ITutorialInstruction {
  /** With a keyboard and mouse. */
  readonly keyboard: string;
  /** With the on-screen touch controls. */
  readonly touch: string;
  /**
   * With a gamepad, buttons named by `{token}` (`TUTORIAL_GAMEPAD_TOKENS`).
   * Only for a line that names controls — one worded the same for the
   * keyboard and the touch screen is shown as it is.
   */
  readonly gamepad?: string;
}

/** Items a step hands out once it is done. */
export interface ITutorialGrantedItem {
  readonly item_type_id: ItemTypeId;
  readonly quantity: number;
}

export interface ITutorialStepDefinition {
  readonly step_id: TutorialStepId;
  /** The panel's heading. */
  readonly title: string;
  /** The directions under it, a line each. */
  readonly instructions: readonly ITutorialInstruction[];
  readonly goal: TTutorialStepGoal;
  /**
   * Items given once the step is done (topped up: whatever of them the
   * player already carries is not handed out twice).
   */
  readonly grants?: readonly ITutorialGrantedItem[];
  /** What the chat tells the player as they finish the step, if anything. */
  readonly completion_message?: string;
}
