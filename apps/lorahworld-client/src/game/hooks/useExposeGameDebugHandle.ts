"use client";

import { useEffect } from "react";
import useDebug from "@/hooks/useDebug";
import useInsecureDevUidAuthIsAllowed from "@/hooks/useInsecureDevUidAuthIsAllowed";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import usePlayerMovementsStore from "@/stores/usePlayerMovementsStore";
import useCameraOrientationStore from "@/stores/useCameraOrientationStore";
import { CAMERA_PITCH_LIMITS } from "@/lib/CameraSettings";

/**
 * A small scripting surface for tooling that drives the game from outside
 * React — the PR screenshot bot uses it to aim one player's camera at
 * another before capturing the multiplayer shot.
 */
export interface ILorahworldGameDebugHandle {
  /** The uid of the player this client controls. */
  uid: string;
  /**
   * The latest server-broadcast position (feet, world units) per player uid —
   * the controlled player included.
   */
  getPlayerPositions: () => Record<string, [number, number, number]>;
  /**
   * Point the mouse-look camera. Yaw in radians where 0 faces +z and the
   * forward vector is (sin yaw, 0, cos yaw); optional pitch in radians
   * (positive looks up), applied to both view modes clamped to each mode's
   * limits.
   */
  setCameraOrientation: (yaw: number, pitch?: number) => void;
}

declare global {
  interface Window {
    __lorahworldDebug?: ILorahworldGameDebugHandle;
  }
}

function clampPitch(pitch: number, mode: keyof typeof CAMERA_PITCH_LIMITS): number {
  const limits = CAMERA_PITCH_LIMITS[mode];
  return Math.min(limits.maxRadians, Math.max(limits.minRadians, pitch));
}

/**
 * Exposes {@link ILorahworldGameDebugHandle} on `window.__lorahworldDebug`
 * while the game is mounted — only when debug mode is enabled (the connect
 * form's Advanced Settings) or the client is built for insecure dev uid auth
 * (local dev / CI stacks, where the PR screenshot bot runs). Production
 * builds with neither flag never expose it.
 */
export default function useExposeGameDebugHandle(): void {
  const debug: boolean = useDebug();
  const insecureDevMode: boolean = useInsecureDevUidAuthIsAllowed();
  const uid: string = useActiveUserUid();

  useEffect(() => {
    if (!debug && !insecureDevMode) {
      return;
    }
    if (typeof window === "undefined") {
      return;
    }

    const handle: ILorahworldGameDebugHandle = {
      uid,
      getPlayerPositions: (): Record<string, [number, number, number]> => {
        const { player_positions } = usePlayerMovementsStore.getState();
        const positions: Record<string, [number, number, number]> = {};
        for (const [playerUid, movement] of Object.entries(player_positions)) {
          positions[playerUid] = [...movement.position];
        }
        return positions;
      },
      setCameraOrientation: (yaw: number, pitch?: number): void => {
        useCameraOrientationStore.setState((state) => ({
          yaw: Math.atan2(Math.sin(yaw), Math.cos(yaw)),
          pitchByMode:
            typeof pitch === "number"
              ? {
                  first_person: clampPitch(pitch, "first_person"),
                  third_person: clampPitch(pitch, "third_person"),
                }
              : state.pitchByMode,
        }));
      },
    };

    window.__lorahworldDebug = handle;
    return (): void => {
      if (window.__lorahworldDebug === handle) {
        delete window.__lorahworldDebug;
      }
    };
  }, [debug, insecureDevMode, uid]);
}
