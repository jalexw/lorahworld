// first-join-flow.ts
//
// The guided welcome a player gets the first time they join a server, as a
// pure state machine: name the character, pick a look (a preset or a random
// roll), confirm. The view dispatches into `firstJoinFlowReducer`; nothing in
// here touches React or the socket, so every transition is unit-testable.

import { z } from "zod";
import {
  createCharacterNameSchema,
  type PlayerAppearanceDefinition,
} from "@lorahworld/common/player";
import type { CharacterAppearancePreset } from "@/lib/character-appearance-presets";

export type FirstJoinStepId = "name" | "look" | "confirm";

export interface FirstJoinStep {
  readonly id: FirstJoinStepId;
  readonly title: string;
}

/** The steps in order, for the indicator at the top of the page. */
export const FIRST_JOIN_STEPS: readonly FirstJoinStep[] = [
  { id: "name", title: "Name" },
  { id: "look", title: "Look" },
  { id: "confirm", title: "Play" },
];

export function firstJoinStepIndex(step: FirstJoinStepId): number {
  return FIRST_JOIN_STEPS.findIndex((candidate) => candidate.id === step);
}

/** How the new character will look: one of the presets, or a random roll. */
export type LookChoice =
  | {
      readonly kind: "preset";
      readonly presetId: string;
      readonly label: string;
      readonly appearance: PlayerAppearanceDefinition;
    }
  | {
      readonly kind: "random";
      readonly label: string;
      readonly appearance: PlayerAppearanceDefinition;
    };

export const RANDOM_LOOK_LABEL = "Surprise me" as const;

export interface FirstJoinFlowState {
  readonly step: FirstJoinStepId;
  /** The name as typed (validated on submit, trimmed when sent). */
  readonly name: string;
  readonly nameError: string | null;
  readonly look: LookChoice | null;
}

export const INITIAL_FIRST_JOIN_FLOW_STATE: FirstJoinFlowState = {
  step: "name",
  name: "",
  nameError: null,
  look: null,
};

export type FirstJoinFlowAction =
  | { readonly type: "setName"; readonly name: string }
  | { readonly type: "submitName" }
  | { readonly type: "choosePreset"; readonly preset: CharacterAppearancePreset }
  | {
      readonly type: "rollRandomLook";
      readonly appearance: PlayerAppearanceDefinition;
    }
  | { readonly type: "continueToConfirm" }
  | { readonly type: "back" }
  /** The server refused the name (taken, or invalid): back to the name step. */
  | { readonly type: "nameRejected"; readonly reason: string };

export type CharacterNameValidation =
  | { readonly ok: true; readonly name: string }
  | { readonly ok: false; readonly message: string };

const characterNameSchema = createCharacterNameSchema(z);

/** Checks a typed name against the shared character name schema. */
export function validateCharacterName(name: string): CharacterNameValidation {
  const trimmed: string = name.trim();
  const result = characterNameSchema.safeParse(trimmed);
  if (result.success) {
    return { ok: true, name: result.data };
  }
  return {
    ok: false,
    message: result.error.issues[0]?.message ?? "That name is not allowed.",
  };
}

export function firstJoinFlowReducer(
  state: FirstJoinFlowState,
  action: FirstJoinFlowAction,
): FirstJoinFlowState {
  switch (action.type) {
    case "setName":
      return { ...state, name: action.name, nameError: null };
    case "submitName": {
      const validation: CharacterNameValidation = validateCharacterName(
        state.name,
      );
      if (!validation.ok) {
        return { ...state, nameError: validation.message };
      }
      return { ...state, name: validation.name, nameError: null, step: "look" };
    }
    case "choosePreset":
      return {
        ...state,
        look: {
          kind: "preset",
          presetId: action.preset.id,
          label: action.preset.name,
          appearance: action.preset.appearance,
        },
      };
    case "rollRandomLook":
      return {
        ...state,
        look: {
          kind: "random",
          label: RANDOM_LOOK_LABEL,
          appearance: action.appearance,
        },
      };
    case "continueToConfirm":
      return state.look === null ? state : { ...state, step: "confirm" };
    case "back":
      if (state.step === "look") {
        return { ...state, step: "name" };
      }
      if (state.step === "confirm") {
        return { ...state, step: "look" };
      }
      return state;
    case "nameRejected":
      return { ...state, step: "name", nameError: action.reason };
  }
}
