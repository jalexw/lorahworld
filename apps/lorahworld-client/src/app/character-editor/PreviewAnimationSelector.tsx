"use client"

import { type ReactElement, useContext } from "react";
import { useAvailableCharacterPreviewAnimations } from "./useAvailableCharacterPreviewAnimationsStore";
import { CharacterEditorDispatchPreviewAnimationContext, CharacterEditorPreviewAnimationContext } from "./CharacterEditorPreviewAnimationContext";
import { Loader2 } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@schemavaults/ui";

function PreviewAnimationSelector(): ReactElement {
  const availableAnimations = useAvailableCharacterPreviewAnimations();
  const activePreviewAnimation: string | null = useContext(CharacterEditorPreviewAnimationContext);
  const setActivePreviewAnimation = useContext(CharacterEditorDispatchPreviewAnimationContext);

  if (!availableAnimations || availableAnimations.size === 0) {
    return (
      <span className="flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin"/>
      </span>
    )
  }

  return (
    <Select value={activePreviewAnimation ?? ""} onValueChange={(value: string): void => {
      setActivePreviewAnimation(value);
      return;
    }}>
      <SelectTrigger>
        <SelectValue placeholder="Select an animation" />
      </SelectTrigger>
      <SelectContent>
        {
          availableAnimations.map(animation => (<SelectItem value={animation.id} key={animation.id} className="hover:cursor-pointer">{animation.label}</SelectItem>))
        }
      </SelectContent>
    </Select>
  )
}

export default PreviewAnimationSelector;
