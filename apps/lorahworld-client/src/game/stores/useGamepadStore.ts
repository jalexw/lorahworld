import { create } from "zustand";
import {
  IDLE_GAMEPAD_MOVEMENT_INPUT,
  type IGamepadMovementInput,
} from "@/game/controls/movement-intent";
import type { GamepadFamily } from "@/game/controls/gamepad/gamepad-family";

export interface IGamepadStore {
  /**
   * A standard-mapped pad is connected — as far as the page can tell:
   * browsers show it none until one of its buttons is pressed with the
   * page open.
   */
  connected: boolean;
  /** Whose button names the prompts use. */
  family: GamepadFamily;
  /**
   * The pad is what the player plays with: its deliberate input came after
   * the mouse's. It engages the aim with no pointer lock to take
   * (`game/controls/aim-engaged.ts`), hides the cursor over the canvas and
   * puts the controller's legend where the mouse's hint goes.
   */
  active: boolean;
  /** What the pad holds for the game loop's movement intent, written every frame. */
  movement: IGamepadMovementInput;
  /** The legend has been up long enough this visit. */
  legendSeen: boolean;
  /**
   * How many game canvases read the pad (the in-game poll,
   * `useGamepadControls`): while one does, the pages' navigator
   * (`page/usePageGamepadNavigation.ts`) leaves the pad alone.
   */
  gameClaims: number;
  /** The game takes the pad; returns the release. */
  claimForGame: () => () => void;
  setConnected: (family: GamepadFamily) => void;
  setActive: (active: boolean) => void;
  setMovement: (movement: IGamepadMovementInput) => void;
  markLegendSeen: () => void;
  /** Let go of everything held (the page lost focus); the crouch toggle stays. */
  release: () => void;
  /** The pad went away: nothing held, nothing toggled, not in use. */
  disconnect: () => void;
}

/** Whether two movement inputs hold the same, so an unchanged frame writes nothing. Pure. */
export function isSameGamepadMovement(a: IGamepadMovementInput, b: IGamepadMovementInput): boolean {
  return (
    a.jump === b.jump &&
    a.crouch === b.crouch &&
    a.sprint === b.sprint &&
    (a.stick === b.stick ||
      (a.stick !== null && b.stick !== null && a.stick.x === b.stick.x && a.stick.y === b.stick.y))
  );
}

/**
 * What a gamepad holds and whether one is in use, written by the pad's
 * per-frame poll — the game's (`game/controls/gamepad/useGamepadControls.ts`)
 * in the game, the pages' navigator elsewhere — and read by the game loop
 * (through `movementIntentFromGamepad`), the aim gate and the HUD, the way
 * the touch controls' store is.
 */
const useGamepadStore = create<IGamepadStore>((set) => ({
  connected: false,
  family: "xbox",
  active: false,
  movement: IDLE_GAMEPAD_MOVEMENT_INPUT,
  legendSeen: false,
  gameClaims: 0,
  claimForGame: () => {
    set((state) => ({ gameClaims: state.gameClaims + 1 }));
    let released: boolean = false;
    return (): void => {
      if (!released) {
        released = true;
        set((state) => ({ gameClaims: Math.max(0, state.gameClaims - 1) }));
      }
    };
  },
  setConnected: (family: GamepadFamily) =>
    set((state) => (state.connected && state.family === family ? state : { connected: true, family })),
  setActive: (active: boolean) => set((state) => (state.active === active ? state : { active })),
  setMovement: (movement: IGamepadMovementInput) =>
    set((state) => (isSameGamepadMovement(state.movement, movement) ? state : { movement })),
  markLegendSeen: () => set((state) => (state.legendSeen ? state : { legendSeen: true })),
  release: () =>
    set((state) => ({
      movement: { ...IDLE_GAMEPAD_MOVEMENT_INPUT, crouch: state.movement.crouch },
    })),
  disconnect: () =>
    set({ connected: false, active: false, movement: IDLE_GAMEPAD_MOVEMENT_INPUT }),
}));

export default useGamepadStore;
