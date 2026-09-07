"use client";

import { type ReactElement, useContext } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@schemavaults/ui";
import {
  isItemTypeId,
  listItemTypeDefinitions,
} from "@lorahworld/common/Inventory";
import { CharacterEditorDispatchPreviewItemContext } from "@/components/character-editor/contexts/CharacterEditorPreviewItemContext";
import useActivePreviewItem from "@/components/character-editor/hooks/useActivePreviewItem";

/** Sentinel select value for previewing the character with empty hands. */
const NO_ITEM_VALUE = "none";

/**
 * Picks which item the 3D preview character holds, so players can see their
 * character gripping each item before equipping it in game.
 */
function PreviewItemSelector(): ReactElement {
  const activePreviewItem = useActivePreviewItem();
  const setActivePreviewItem = useContext(
    CharacterEditorDispatchPreviewItemContext,
  );

  return (
    <Select
      value={activePreviewItem ?? NO_ITEM_VALUE}
      onValueChange={(value: string): void => {
        setActivePreviewItem(isItemTypeId(value) ? value : null);
      }}
    >
      <SelectTrigger className="max-w-[12rem]">
        <SelectValue placeholder="Select an item" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={NO_ITEM_VALUE} className="hover:cursor-pointer">
          None
        </SelectItem>
        {listItemTypeDefinitions().map((item) => (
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
  );
}

export default PreviewItemSelector;
