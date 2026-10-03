"use client";

import { type ReactElement, useContext } from "react";
import { useAvailableCharacterPreviewAnimations } from "@/components/character-editor/hooks/useAvailableCharacterPreviewAnimationsStore";
import { CharacterEditorDispatchPreviewAnimationContext } from "@/components/character-editor/contexts/CharacterEditorPreviewAnimationContext";
import { Loader2, Play } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@schemavaults/ui";
import useActivePreviewAnimation from "@/components/character-editor/hooks/useActivePreviewAnimation";
import type { CharacterAnimationClipId } from "@/game/character";
import PreviewToolbarTooltip from "./PreviewToolbarTooltip";

/** Picks the clip the preview character plays; an item of the preview toolbar. */
function PreviewAnimationSelector(): ReactElement {
  const availableAnimations = useAvailableCharacterPreviewAnimations();
  const activePreviewAnimation = useActivePreviewAnimation();
  const setActivePreviewAnimation = useContext(
    CharacterEditorDispatchPreviewAnimationContext,
  );

  if (!availableAnimations || availableAnimations.size === 0) {
    return (
      <span
        role="status"
        aria-label="Loading animations"
        className="flex h-8 w-44 items-center justify-center"
      >
        <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
      </span>
    );
  }

  return (
    <Select
      value={activePreviewAnimation ?? ""}
      onValueChange={(value: string): void => {
        function isClipId(
          clip_id: string,
        ): clip_id is CharacterAnimationClipId {
          if (!availableAnimations) return false;
          return availableAnimations?.hasClip(clip_id satisfies string as any);
        }

        if (isClipId(value)) {
          setActivePreviewAnimation(value);
        }
        return;
      }}
    >
      <PreviewToolbarTooltip label="Animation">
        {/* data-toolbar-item + tabIndex join the toolbar's arrow-key focus */}
        <SelectTrigger
          size="sm"
          aria-label="Animation"
          data-toolbar-item=""
          tabIndex={-1}
          className="w-44"
        >
          <Play aria-hidden="true" />
          <SelectValue placeholder="Select an animation" />
        </SelectTrigger>
      </PreviewToolbarTooltip>
      <SelectContent>
        {availableAnimations.map((animation) => (
          <SelectItem
            value={animation.id}
            key={animation.id}
            className="hover:cursor-pointer"
          >
            {animation.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export default PreviewAnimationSelector;
