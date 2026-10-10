"use client";

import type { ReactNode } from "react";
import type { IGameActions } from "@/game/controls/game-actions";
import useTouchControlsStore from "@/stores/useTouchControlsStore";
import VirtualJoystick from "./VirtualJoystick";
import TouchActionCluster from "./TouchActionCluster";
import TouchMenuBar from "./TouchMenuBar";
import TouchControlsHint from "./TouchControlsHint";

export interface TouchControlsProps {
  actions: IGameActions;
}

/**
 * The on-screen controls for a touch screen, over the HUD while the touch
 * controls are on (`useTouchControlsStore`, kept in step with the device
 * and the game menu's setting by `useSyncTouchControlsEnabled`): the
 * movement stick under the left thumb, the action buttons under the right,
 * and the menu row along the top. Looking around is a drag on the canvas
 * itself (`controls/useTouchLook.ts`), so nothing is drawn for it.
 */
export default function TouchControls({ actions }: TouchControlsProps): ReactNode {
  const enabled: boolean = useTouchControlsStore((state) => state.enabled);
  if (!enabled) {
    return null;
  }
  return (
    <>
      <VirtualJoystick />
      <TouchActionCluster actions={actions} />
      <TouchMenuBar />
      <TouchControlsHint />
    </>
  );
}
