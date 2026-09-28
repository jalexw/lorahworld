"use client";

import { useFrame } from "@react-three/fiber";
import useKeyboardInput, {
  type KeyboardState,
} from "@/game/controls/useKeyboardInput";
import useMovementControls from "@/game/controls/useMovementControls";
import useDebug from "@/hooks/useDebug";
import useGameMenuOpenStore from "@/stores/useGameMenuOpenStore";
import useChatStore from "@/stores/useChatStore";
import useInventoryOpenStore from "@/stores/useInventoryOpenStore";
import useMapOpenStore from "@/stores/useMapOpenStore";
import useSkillsOpenStore from "@/stores/useSkillsOpenStore";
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
  const gameMenu = useGameMenuOpenStore();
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

    // Get current keyboard state
    const keys: KeyboardState = getKeys();

    const escape: boolean = isEscapeKeyPressed(keys);

    // Chat state is read fresh each frame; the chat input handles its own
    // keys (Enter/Esc) and recently-closed chat gets the same cooldown as
    // the menu so a held Esc doesn't immediately reopen the menu.
    const chat = useChatStore.getState();
    const chatOpen: boolean = chat.open;
    const wasChatStateModifiedRecently: boolean =
      Math.abs(Date.now() - chat.lastStateModification) <
      MENU_BUTTON_PRESS_COOLDOWN_MS;

    // The inventory menu closes itself on Escape (it is a dialog); the
    // same cooldown keeps that Escape from opening the game menu too.
    const inventoryMenu = useInventoryOpenStore.getState();
    const inventoryOpen: boolean = inventoryMenu.open;
    const wasInventoryStateModifiedRecently: boolean =
      Math.abs(Date.now() - inventoryMenu.lastStateModification) <
      MENU_BUTTON_PRESS_COOLDOWN_MS;

    // Likewise the full-screen map (M), also a dialog closed by Escape.
    const mapDialog = useMapOpenStore.getState();
    const mapOpen: boolean = mapDialog.open;
    const wasMapStateModifiedRecently: boolean =
      Math.abs(Date.now() - mapDialog.lastStateModification) <
      MENU_BUTTON_PRESS_COOLDOWN_MS;

    // ...and the skills dialog (K).
    const skillsDialog = useSkillsOpenStore.getState();
    const skillsOpen: boolean = skillsDialog.open;
    const wasSkillsStateModifiedRecently: boolean =
      Math.abs(Date.now() - skillsDialog.lastStateModification) <
      MENU_BUTTON_PRESS_COOLDOWN_MS;

    const wasMenuStateModifiedRecently: boolean =
      Math.abs(Date.now() - gameMenu.lastStateModification) <
      MENU_BUTTON_PRESS_COOLDOWN_MS;
    const canToggleMenu: boolean =
      !chatOpen &&
      !wasChatStateModifiedRecently &&
      !wasMenuStateModifiedRecently &&
      !inventoryOpen &&
      !wasInventoryStateModifiedRecently &&
      !mapOpen &&
      !wasMapStateModifiedRecently &&
      !skillsOpen &&
      !wasSkillsStateModifiedRecently;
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

    // Suppress movement while the menu or the chat input is open (keys
    // held before opening the chat would otherwise keep the player moving
    // while they type), and while dead.
    const shouldSendMovementInputs: boolean =
      !gameMenu.open &&
      !chatOpen &&
      !inventoryOpen &&
      !mapOpen &&
      !skillsOpen &&
      !dead;

    // Handle movement. While the menu is open, keep the loop running with
    // no keys held: the server would otherwise keep applying the last
    // input it received (e.g. a held movement key) forever.
    measurePerf("input.movement", (): void =>
      handleMovement(shouldSendMovementInputs ? keys : {}, clampedDeltaTime),
    );
  }, INPUT_FRAME_PRIORITY);
}
