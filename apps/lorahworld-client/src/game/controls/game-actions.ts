// game-actions.ts
//
// The two hands of the Minecraft-style controls as plain callbacks, so the
// mouse buttons (useCombatControls' own listeners) and the touch controls'
// action buttons (hud/touch/) press the very same code: one path decides
// what the equipped item does, however the press arrived.

export interface IGameActions {
  /**
   * The "attack" hand went down (left mouse button, the Attack button):
   * swing the weapon, cast the selected spell, start drawing the bow, or
   * start mining the aimed block — for as long as it is held.
   */
  pressPrimary: () => void;
  /** The "attack" hand came up: loose the drawn bow, abandon the break in progress. */
  releasePrimary: () => void;
  /**
   * The "use" hand (right mouse button, the Use button): place the held
   * block, eat, open the aimed chest, harvest, till, sow, the focus's
   * second spell, or lower a drawn bow.
   */
  pressSecondary: () => void;
}

/** Actions that do nothing: before the controls have mounted. */
export const NO_GAME_ACTIONS: IGameActions = Object.freeze({
  pressPrimary: (): void => undefined,
  releasePrimary: (): void => undefined,
  pressSecondary: (): void => undefined,
});
