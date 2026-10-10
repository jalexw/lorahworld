import { create } from "zustand";
import type { IJoystickVector } from "@/game/controls/virtual-joystick";
import type { ITouchMovementInput } from "@/game/controls/movement-intent";

export interface ITouchInputStore extends ITouchMovementInput {
  /**
   * Whether the player has used the touch controls at all this session (a
   * push on the stick, a drag to look): the HUD's one-line hint about them
   * goes away once they have.
   */
  interacted: boolean;
  /** The stick moved (a finger on it), or let go (null). */
  setStick: (stick: IJoystickVector | null) => void;
  /** The jump button went down (true) or came up (false). */
  setJump: (held: boolean) => void;
  /** The crouch toggle was tapped. */
  toggleCrouch: () => void;
  setCrouch: (crouching: boolean) => void;
  markInteracted: () => void;
  /**
   * Let go of everything held: the stick and the jump button (a toggle like
   * the crouch is a deliberate state and stays). Called when the page loses
   * focus or the touch controls go away, so a finger whose lift was never
   * seen cannot keep the character running.
   */
  release: () => void;
}

/**
 * What the touch controls hold right now, written by the joystick and the
 * action buttons and read by the game loop every frame (through
 * `movementIntentFromTouch`), the way the keyboard's held keys are.
 */
const useTouchInputStore = create<ITouchInputStore>((set) => ({
  stick: null,
  jump: false,
  crouch: false,
  interacted: false,
  setStick: (stick: IJoystickVector | null) => set({ stick }),
  setJump: (held: boolean) => set({ jump: held }),
  toggleCrouch: () => set((state) => ({ crouch: !state.crouch })),
  setCrouch: (crouching: boolean) => set({ crouch: crouching }),
  markInteracted: () =>
    set((state) => (state.interacted ? state : { interacted: true })),
  release: () => set({ stick: null, jump: false }),
}));

export default useTouchInputStore;
