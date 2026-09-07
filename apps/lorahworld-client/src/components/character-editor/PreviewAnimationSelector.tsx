"use client";

import { type ReactElement, useContext } from "react";
import { useAvailableCharacterPreviewAnimations } from "@/components/character-editor/hooks/useAvailableCharacterPreviewAnimationsStore";
import { CharacterEditorDispatchPreviewAnimationContext } from "@/components/character-editor/contexts/CharacterEditorPreviewAnimationContext";
import { Loader2 } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@schemavaults/ui";
import useActivePreviewAnimation from "@/components/character-editor/hooks/useActivePreviewAnimation";
import type { CharacterAnimationClipId } from "@/game/character";

function PreviewAnimationSelector(): ReactElement {
  const availableAnimations = useAvailableCharacterPreviewAnimations();
  const activePreviewAnimation = useActivePreviewAnimation();
  const setActivePreviewAnimation = useContext(
    CharacterEditorDispatchPreviewAnimationContext,
  );

  if (!availableAnimations || availableAnimations.size === 0) {
    return (
      <span className="flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin" />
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
      <SelectTrigger className="max-w-[12rem]">
        <SelectValue placeholder="Select an animation" />
      </SelectTrigger>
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
