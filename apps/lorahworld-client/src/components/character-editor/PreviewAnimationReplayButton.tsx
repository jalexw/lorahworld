"use client";

import type { ReactElement } from "react";
import {
  Button,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@schemavaults/ui";
import { RotateCcw } from "lucide-react";
import { useAvailableCharacterPreviewAnimations } from "@/components/character-editor/hooks/useAvailableCharacterPreviewAnimationsStore";
import useActivePreviewAnimation from "@/components/character-editor/hooks/useActivePreviewAnimation";
import useReplayPreviewAnimation from "@/components/character-editor/hooks/useReplayPreviewAnimation";
import { shouldOfferPreviewAnimationReplay } from "@/components/character-editor/preview-animation-replay";

/**
 * Replays the selected preview animation. Only rendered for one-shot clips
 * (`loop: false` — attack swings, spell casts), which clamp on their final
 * pose and would otherwise have to be re-selected to be watched again.
 */
export default function PreviewAnimationReplayButton(): ReactElement | null {
  const availableAnimations = useAvailableCharacterPreviewAnimations();
  const activePreviewAnimation = useActivePreviewAnimation();
  const replayPreviewAnimation = useReplayPreviewAnimation();

  if (
    !shouldOfferPreviewAnimationReplay(
      availableAnimations,
      activePreviewAnimation,
    )
  ) {
    return null;
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          onClick={(e): void => {
            e.preventDefault();
            replayPreviewAnimation();
          }}
          className="flex flex-row gap-2 flex-nowrap"
        >
          <RotateCcw className="h-4 w-4" />
          Play again
        </Button>
      </TooltipTrigger>
      <TooltipContent>
        Play this one-shot animation again from the start
      </TooltipContent>
    </Tooltip>
  );
}
