"use client";

import { useFrame } from "@react-three/fiber";
import useKeyboardInput, {
  type KeyboardState,
} from "@/game/controls/useKeyboardInput";
import useMovementControls from "@/game/controls/useMovementControls";
import {
  IDLE_MOVEMENT_INTENT,
  mergeMovementIntents,
  movementIntentFromGamepad,
  movementIntentFromKeys,
  movementIntentFromTouch,
  type MovementIntent,
} from "@/game/controls/movement-intent";
import useTouchInputStore from "@/stores/useTouchInputStore";
import useGamepadStore from "@/stores/useGamepadStore";
import useDebug from "@/hooks/useDebug";
import useGameMenuOpenStore from "@/stores/useGameMenuOpenStore";
import useChatStore from "@/stores/useChatStore";
import {
  isMenuDialogOpen,
  wasMenuDialogToggledRecently,
} from "@/stores/menu-dialogs";
import usePlayerStatesStore from "@/stores/usePlayerStatesStore";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import { measurePerf } from "@/game/perf/frame-profiler-instance";
import { INPUT_FRAME_PRIORITY } from "@/game/frameLoopPriorities";

function isEscapeKeyPressed(keys: KeyboardState): boolean {
  if (keys["Escape"] || keys["escape"]) {
    return true;
  }
  return false;
}

const MENU_BUTTON_PRESS_COOLDOWN_MS: number = 275;

/**
 * The most real time one frame may feed the fixed-step input loop: a long
 * stall (a hidden tab, a shader compile) is dropped rather than replayed as
 * a burst of physics steps.
 */
const MAX_FRAME_DELTA_SECONDS = 1 / 30;

export function useGameLoop(): void {
  const debug: boolean = useDebug();
  const { getKeys } = useKeyboardInput();
  const { handleMovement } = useMovementControls();
  const uid: string = useActiveUserUid();

  // Runs inside the render loop, ahead of the character transforms and the
  // camera (see frameLoopPriorities.ts): the local prediction is advanced
  // by this frame's time before the frame draws it, so the controlled
  // character never renders a frame behind its own physics.
  useFrame((_state, deltaTime: number) => {
    // Limit delta time to prevent large jumps
    const clampedDeltaTime = Math.min(
      Math.max(deltaTime, 0),
      MAX_FRAME_DELTA_SECONDS,
    );

    // Get current keyboard state, and what the touch controls and a
    // gamepad hold (a pushed stick steers over the keys; see
    // movement-intent.ts — the pad was polled just before, at
    // GAMEPAD_FRAME_PRIORITY)
    const keys: KeyboardState = getKeys();
    const intent: MovementIntent = mergeMovementIntents(
      movementIntentFromKeys(keys),
      movementIntentFromTouch(useTouchInputStore.getState()),
      movementIntentFromGamepad(useGamepadStore.getState().movement),
    );

    const escape: boolean = isEscapeKeyPressed(keys);

    // Read fresh each frame, never subscribed: the scene calls this hook,
    // and a re-render there re-renders the whole world
    const gameMenu = useGameMenuOpenStore.getState();

    // Chat state is read fresh each frame; the chat input handles its own
    // keys (Enter/Esc) and recently-closed chat gets the same cooldown as
    // the menu so a held Esc doesn't immediately reopen the menu.
    const chat = useChatStore.getState();
    const chatOpen: boolean = chat.open;
    const wasChatStateModifiedRecently: boolean =
      Math.abs(Date.now() - chat.lastStateModification) <
      MENU_BUTTON_PRESS_COOLDOWN_MS;

    // The menu dialogs (the inventory, the skills, the map, an open chest
    // — see menu-dialogs.ts) close themselves on Escape; the same cooldown
    // keeps that Escape from opening the game menu too.
    const dialogOpen: boolean = isMenuDialogOpen();
    const wasDialogStateModifiedRecently: boolean = wasMenuDialogToggledRecently(
      MENU_BUTTON_PRESS_COOLDOWN_MS,
    );

    const wasMenuStateModifiedRecently: boolean =
      Math.abs(Date.now() - gameMenu.lastStateModification) <
      MENU_BUTTON_PRESS_COOLDOWN_MS;
    const canToggleMenu: boolean =
      !chatOpen &&
      !wasChatStateModifiedRecently &&
      !wasMenuStateModifiedRecently &&
      !dialogOpen &&
      !wasDialogStateModifiedRecently;
    if (!gameMenu.open && escape && canToggleMenu) {
      if (debug) {
        console.log("[useGameLoop] Opening game menu");
      }
      gameMenu.openMenu();
    } else if (gameMenu.open && escape && canToggleMenu) {
      if (debug) {
        console.log("[useGameLoop] Closing game menu");
      }
      gameMenu.closeMenu();
    }

    // A dead player can't move: the server drops their inputs, so
    // predicting from held keys would only walk the fading body away and
    // rubber-band it back on every broadcast. (undefined = no state
    // broadcast yet, i.e. not spawned rather than dead.)
    const localPlayerState = usePlayerStatesStore.getState().player_states[uid];
    const dead: boolean =
      localPlayerState !== undefined && localPlayerState.health <= 0;

    // Suppress movement while the menu, a menu dialog or the chat input is
    // open (keys held before opening the chat would otherwise keep the
    // player moving while they type), and while dead.
    const shouldSendMovementInputs: boolean =
      !gameMenu.open && !chatOpen && !dialogOpen && !dead;

    // Handle movement. While the menu is open, keep the loop running with
    // nothing held: the server would otherwise keep applying the last
    // input it received (e.g. a held movement key) forever.
    measurePerf("input.movement", (): void =>
      handleMovement(
        shouldSendMovementInputs ? intent : IDLE_MOVEMENT_INTENT,
        clampedDeltaTime,
      ),
    );
  }, INPUT_FRAME_PRIORITY);
}
