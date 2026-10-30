"use client";

import { useEffect } from "react";
import useMapEditorStore from "@/stores/useMapEditorStore";
import { isMenuDialogOpen } from "@/stores/menu-dialogs";
import isKeyboardClaimedElsewhere from "@/game/controls/isKeyboardClaimedElsewhere";
import { isAimEngaged } from "@/game/controls/aim-engaged";
import { readPlayerGameMode } from "@/game/hooks/usePlayerGameMode";
import { mapEditorKeyAction } from "@/game/map-editor/map-editor-keys";
import { aimedBlockType } from "@/game/map-editor/map-editor-block-edits";
import { playSoundEffect } from "@/game/audio/GameAudioPlayer";

/**
 * The map editor's keys (see `map-editor-keys.ts`) — P opens its panel,
 * 1-3 pick the tool, R turns the prefab, [ and ] size the brush — and a
 * middle click, which picks the block under the crosshair into the
 * palette. Only while the local player's game mode edits the map; the
 * panel's key will not open it over another menu dialog.
 */
export default function useMapEditorKeyBindings(uid: string): void {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      if (isKeyboardClaimedElsewhere(event) || !readPlayerGameMode(uid).edits_map) {
        return;
      }
      const action = mapEditorKeyAction(event.code, event.shiftKey);
      if (!action) {
        return;
      }
      const editor = useMapEditorStore.getState();
      if (action.kind === "toggle_panel") {
        if (isMenuDialogOpen("mapEditor")) {
          return;
        }
        event.preventDefault();
        if (!editor.open && document.pointerLockElement) {
          document.exitPointerLock();
        }
        editor.togglePanel();
        return;
      }
      if (isMenuDialogOpen()) {
        return;
      }
      event.preventDefault();
      switch (action.kind) {
        case "select_tool":
          editor.selectTool(action.tool);
          return;
        case "rotate":
          editor.rotate(action.direction);
          playSoundEffect("equip_swap");
          return;
        case "resize_brush":
          editor.setRadius(editor.radius + action.by);
          return;
      }
    }

    function handleMouseDown(event: MouseEvent): void {
      if (event.button !== 1 || !isAimEngaged() || isMenuDialogOpen() || !readPlayerGameMode(uid).edits_map) {
        return;
      }
      event.preventDefault();
      const picked = aimedBlockType(uid);
      if (picked) {
        useMapEditorStore.getState().selectBlock(picked);
        playSoundEffect("equip_swap");
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("mousedown", handleMouseDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("mousedown", handleMouseDown);
    };
  }, [uid]);
}
