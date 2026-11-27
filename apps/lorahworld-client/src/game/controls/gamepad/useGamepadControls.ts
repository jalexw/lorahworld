"use client";

import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import useGamepadStore from "@/stores/useGamepadStore";
import useCameraOrientationStore from "@/stores/useCameraOrientationStore";
import useCameraViewModeStore from "@/stores/useCameraViewModeStore";
import useGameMenuOpenStore from "@/stores/useGameMenuOpenStore";
import useChatStore from "@/stores/useChatStore";
import { readOpenMenuDialog } from "@/stores/menu-dialogs";
import { isPlayerDead } from "@/game/hooks/usePlayerAlive";
import { readPlayerGameMode } from "@/game/hooks/usePlayerGameMode";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import { GAMEPAD_FRAME_PRIORITY } from "@/game/frameLoopPriorities";
import type { IGameActions } from "../game-actions";
import { hasDeliberateInput, pickActiveGamepad } from "./gamepad-active-pad";
import { gamepadFamilyFromId } from "./gamepad-family";
import {
  INITIAL_GAMEPAD_STATE,
  stepGamepad,
  type IGamepadContext,
  type IGamepadState,
} from "./gamepad-step";
import { runGamepadCommand } from "./gamepad-commands";
import { gamepadGameActions } from "./gamepad-game-actions";
import useGamepadPageListeners, { releaseGamepadHands } from "./useGamepadPageListeners";

/** Seconds of play with a pad after which its legend goes away. */
export const GAMEPAD_LEGEND_SECONDS = 45 as const satisfies number;

/**
 * The most frame time one look turn may take: a stall (a shader compile, a
 * hidden tab) must not spin the view, while a slow machine's 10 fps still
 * turns at the full rate.
 */
const MAX_LOOK_FRAME_SECONDS = 0.1 as const satisfies number;

function readGamepads(): ReadonlyArray<Gamepad | null> {
  if (typeof navigator === "undefined" || typeof navigator.getGamepads !== "function") {
    return [];
  }
  try {
    return navigator.getGamepads();
  } catch {
    // A document the permissions policy denies the gamepads throws
    return [];
  }
}

function readGamepadContext(uid: string): IGamepadContext {
  return {
    gameMenuOpen: useGameMenuOpenStore.getState().open,
    openDialog: readOpenMenuDialog(),
    chatOpen: useChatStore.getState().open,
    editsMap: readPlayerGameMode(uid).edits_map,
    dead: isPlayerDead(uid),
  };
}

/**
 * Plays the game with a gamepad: each frame, before the input loop, reads
 * the pad in use (`navigator.getGamepads()`; the API has no events for
 * input), steps it (`stepGamepad`) and carries the frame out — the
 * movement into the gamepad store for the game loop's intent, the right
 * stick's turn into the camera orientation, the triggers through the
 * HUD's two hands, the presses' commands through the keys' and the touch
 * menu row's code. Forgets the pad when it goes; the page's side — focus
 * lost, the mouse taking over, the hidden cursor — is in
 * `useGamepadPageListeners`. Mounted inside the canvas.
 */
export function useGamepadControls(): void {
  const uid: string = useActiveUserUid();
  const connectionRef = useGameServerConnectionRef();
  const canvas = useThree((state) => state.gl.domElement);
  const stateRef = useRef<IGamepadState>(INITIAL_GAMEPAD_STATE);
  const padIndexRef = useRef<number | null>(null);
  const mouseTravelRef = useRef<number>(0);
  const legendSecondsRef = useRef<number>(0);

  useGamepadPageListeners(canvas, { stateRef, padIndexRef, mouseTravelRef });

  useFrame((_state, deltaSeconds: number) => {
    const store = useGamepadStore.getState();
    const current = pickActiveGamepad(readGamepads(), padIndexRef.current);
    if (!current) {
      if (padIndexRef.current !== null || store.connected) {
        // The pad went away (unplugged, out of battery)
        releaseGamepadHands(stateRef);
        stateRef.current = INITIAL_GAMEPAD_STATE;
        padIndexRef.current = null;
        store.disconnect();
      }
      return;
    }
    padIndexRef.current = current.pad.index;
    store.setConnected(gamepadFamilyFromId(current.pad.id));

    const frame = stepGamepad(
      stateRef.current,
      current.snapshot,
      readGamepadContext(uid),
      Math.min(Math.max(deltaSeconds, 0), MAX_LOOK_FRAME_SECONDS),
    );
    stateRef.current = frame.state;

    if (hasDeliberateInput(current.snapshot)) {
      mouseTravelRef.current = 0;
      store.setActive(true);
    }
    store.setMovement(frame.movement);

    if (frame.look.yaw !== 0 || frame.look.pitch !== 0) {
      // Radians already: a sensitivity of 1 per "pixel"
      useCameraOrientationStore
        .getState()
        .applyMouseLookDelta(frame.look.yaw, -frame.look.pitch, useCameraViewModeStore.getState().mode, 1);
    }

    const actions: IGameActions = gamepadGameActions();
    if (frame.primary === "press") {
      actions.pressPrimary();
    } else if (frame.primary === "release") {
      actions.releasePrimary();
    }
    if (frame.secondary === "press") {
      actions.pressSecondary();
    }
    for (const command of frame.commands) {
      runGamepadCommand(command, { uid, connection: connectionRef.current });
    }

    const { active, legendSeen } = useGamepadStore.getState();
    if (active && !legendSeen) {
      legendSecondsRef.current += deltaSeconds;
      if (legendSecondsRef.current >= GAMEPAD_LEGEND_SECONDS) {
        store.markLegendSeen();
      }
    }
  }, GAMEPAD_FRAME_PRIORITY);
}

export default useGamepadControls;
