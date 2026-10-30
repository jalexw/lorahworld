"use client";

import { useEffect } from "react";
import useMapEditorStore from "@/stores/useMapEditorStore";

/**
 * Shut the map editor's panel when the local player stops editing the map
 * (an admin switched their game mode with it open): its store would
 * otherwise go on counting as an open menu dialog, pausing the game's
 * controls with no panel left to close.
 */
export default function useCloseMapEditorWhenLeft(edits_map: boolean): void {
  useEffect(() => {
    if (!edits_map && useMapEditorStore.getState().open) {
      useMapEditorStore.getState().setOpen(false);
    }
  }, [edits_map]);
}
