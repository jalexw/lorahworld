// gamepad-game-actions.ts
//
// The two hands for the gamepad's triggers. They are the HUD's
// (`useCombatControls`, mounted outside the canvas, also hands them to the
// touch buttons), while the pad is read inside the canvas's frame loop, so
// the HUD registers them here (`useRegisterGamepadGameActions`) and the
// poll presses whichever are registered.

import { useEffect } from "react";
import { NO_GAME_ACTIONS, type IGameActions } from "../game-actions";

let registered: IGameActions = NO_GAME_ACTIONS;

/** Make `actions` the triggers' hands; returns the unregister. */
export function registerGamepadGameActions(actions: IGameActions): () => void {
  registered = actions;
  return (): void => {
    if (registered === actions) {
      registered = NO_GAME_ACTIONS;
    }
  };
}

/** The hands the triggers press (no-ops before the HUD mounts). */
export function gamepadGameActions(): IGameActions {
  return registered;
}

/** {@link registerGamepadGameActions} for as long as the calling component is mounted. */
export function useRegisterGamepadGameActions(actions: IGameActions): void {
  useEffect(() => registerGamepadGameActions(actions), [actions]);
}
