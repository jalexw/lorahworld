"use client";

import type { ReactElement } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@schemavaults/ui";
import {
  getEquipmentSlotDefinition,
  getWearableDefinition,
  listWearableItemTypes,
  type EquipmentSlotId,
} from "@lorahworld/common/Equipment";
import { isItemTypeId, type ItemTypeDefinition } from "@lorahworld/common/Inventory";
import ColorPicker from "@/components/character-editor/color-picker";
import useCharacterEditorConfig from "@/components/character-editor/hooks/useCharacterEditorConfig";
import {
  usePreviewEquipmentSelection,
  useSetPreviewEquipmentSelection,
} from "@/components/character-editor/hooks/usePreviewEquipment";
import { getPreviewDefaultDye } from "@/components/character-editor/preview-equipment";

/** Sentinel select value for wearing nothing in the slot. */
const NOTHING_VALUE = "none";

export interface TryOnSlotProps {
  slot: EquipmentSlotId;
  /** Swatches offered for a tintable item's dye. */
  dyePresets: readonly string[];
}

/**
 * One equipment slot of the editor's dress-up: a picker of every wearable
 * that goes there (or nothing), and, for a tintable item, its dye — which
 * starts as the slot's default colour and can be changed to see the piece in
 * any colour. Try-on only: what a character actually wears in the world is
 * their server-side equipment.
 */
export default function TryOnSlot({ slot, dyePresets }: TryOnSlotProps): ReactElement {
  const config = useCharacterEditorConfig();
  const selection = usePreviewEquipmentSelection();
  const setSelection = useSetPreviewEquipmentSelection();
  const worn = selection[slot];
  const wearable = worn ? getWearableDefinition(worn.item_type_id) : null;
  const options: readonly ItemTypeDefinition[] = listWearableItemTypes(slot);
  const definition = getEquipmentSlotDefinition(slot);
  const dye: string | null =
    worn && wearable?.tintable
      ? (worn.color ?? getPreviewDefaultDye(config, slot, worn.item_type_id))
      : null;

  return (
    <div className="flex flex-col gap-2">
      <label className="text-sm font-medium" title={definition.description}>
        {definition.display_name}
      </label>
      <Select
        value={worn?.item_type_id ?? NOTHING_VALUE}
        onValueChange={(value: string): void => {
          setSelection((current) => ({
            ...current,
            [slot]: isItemTypeId(value) ? { item_type_id: value, color: null } : null,
          }));
        }}
      >
        <SelectTrigger className="max-w-[16rem]" aria-label={`${definition.display_name} item`}>
          <SelectValue placeholder="Nothing" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NOTHING_VALUE} className="hover:cursor-pointer">
            Nothing
          </SelectItem>
          {options.map((item) => (
            <SelectItem
              value={item.item_type_id}
              key={item.item_type_id}
              className="hover:cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <img
                  src={item.icon_path}
                  alt=""
                  aria-hidden
                  draggable={false}
                  className="h-4 w-4 object-contain [image-rendering:pixelated]"
                />
                {item.display_name}
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {dye !== null && worn && (
        <ColorPicker
          color={dye}
          onChange={(color: string) =>
            setSelection((current) => ({
              ...current,
              [slot]: { item_type_id: worn.item_type_id, color },
            }))
          }
          presets={[...dyePresets]}
        />
      )}
    </div>
  );
}
