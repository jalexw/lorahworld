"use client";

import { useContext, useMemo, type Dispatch, type SetStateAction } from "react";
import type { EquipmentLoadout } from "@lorahworld/common/Equipment";
import {
  CharacterEditorDispatchPreviewEquipmentContext,
  CharacterEditorPreviewEquipmentContext,
} from "@/components/character-editor/contexts/CharacterEditorPreviewEquipmentContext";
import {
  resolvePreviewEquipment,
  type PreviewEquipmentSelection,
} from "../preview-equipment";
import useCharacterEditorConfig from "./useCharacterEditorConfig";

/** The try-on selection (per slot: item and dye), and its setter. */
export function usePreviewEquipmentSelection(): PreviewEquipmentSelection {
  return useContext(CharacterEditorPreviewEquipmentContext);
}

export function useSetPreviewEquipmentSelection(): Dispatch<
  SetStateAction<PreviewEquipmentSelection>
> {
  return useContext(CharacterEditorDispatchPreviewEquipmentContext);
}

/** The loadout the preview rig is dressed in: the selection resolved against the current default dyes. */
export default function usePreviewEquipment(): EquipmentLoadout {
  const selection = usePreviewEquipmentSelection();
  const config = useCharacterEditorConfig();
  return useMemo(
    () => resolvePreviewEquipment(config, selection),
    [config, selection],
  );
}
