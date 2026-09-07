"use client";

import type { ReactElement } from "react";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@schemavaults/ui";
import { Grid3x3, Hand, Play, Rotate3d, Settings2, Wand2 } from "lucide-react";
import useShouldDisplayViewportGrid from "@/components/character-editor/hooks/useShouldDisplayViewportGrid";
import useIsPreviewRotating, {
  useSetIsPreviewRotating,
} from "@/components/character-editor/hooks/useIsPreviewRotating";
import PreviewAnimationSelector from "./PreviewAnimationSelector";
import PreviewAnimationReplayButton from "./PreviewAnimationReplayButton";
import PreviewItemSelector from "./PreviewItemSelector";
import RandomizeCharacterAppearanceButton from "./RandomizeCharacterAppearanceButton";
import ResetCharacterAppearanceToDefaultButton from "./ResetCharacterAppearanceToDefaultButton";

function ViewportGridSetting(): ReactElement {
  const grid = useShouldDisplayViewportGrid();

  return (
    <div className="flex items-center justify-between gap-4 rounded-md border p-3">
      <label className="flex items-center gap-2 text-sm font-medium">
        <Grid3x3 className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
        Grid
      </label>
      <Button
        variant={grid.showViewportGrid ? "default" : "outline"}
        size="sm"
        onClick={(): void => {
          grid.setShowViewportGrid(!grid.showViewportGrid);
        }}
      >
        {grid.showViewportGrid ? "Hide Grid" : "Show Grid"}
      </Button>
    </div>
  );
}

function AutoRotateSetting(): ReactElement {
  const isRotating: boolean = useIsPreviewRotating();
  const setIsRotating = useSetIsPreviewRotating();

  return (
    <div className="flex items-center justify-between gap-4 rounded-md border p-3">
      <label className="flex items-center gap-2 text-sm font-medium">
        <Rotate3d
          className="w-4 h-4 text-muted-foreground"
          aria-hidden="true"
        />
        Auto-rotate
      </label>
      <Button
        variant={isRotating ? "default" : "outline"}
        size="sm"
        onClick={(e): void => {
          e.preventDefault();
          setIsRotating((rotating) => !rotating);
        }}
      >
        {isRotating ? "Stop" : "Rotate"}
      </Button>
    </div>
  );
}

/**
 * Picks the clip the preview character plays. The replay button only renders
 * for one-shot clips, which clamp on their last pose.
 */
function AnimationSetting(): ReactElement {
  return (
    <div className="flex items-center justify-between gap-4 rounded-md border p-3">
      <label className="flex items-center gap-2 text-sm font-medium">
        <Play className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
        Animation
      </label>
      <div className="flex min-w-0 items-center gap-2">
        <PreviewAnimationSelector />
        <PreviewAnimationReplayButton />
      </div>
    </div>
  );
}

function HeldItemSetting(): ReactElement {
  return (
    <div className="flex items-center justify-between gap-4 rounded-md border p-3">
      <label className="flex items-center gap-2 text-sm font-medium">
        <Hand className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
        Held item
      </label>
      <PreviewItemSelector />
    </div>
  );
}

/**
 * A second home for the randomize/reset buttons that also sit in the preview
 * card's header, so the appearance actions stay reachable without scrolling
 * back up to the viewport.
 */
function CharacterAppearanceActions(): ReactElement {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border p-3">
      <label className="flex items-center gap-2 text-sm font-medium">
        <Wand2 className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
        Appearance
      </label>
      <div className="flex flex-wrap gap-2">
        <RandomizeCharacterAppearanceButton />
        <ResetCharacterAppearanceToDefaultButton />
      </div>
    </div>
  );
}

/**
 * Full-width row (below the preview and the customization tabs) holding the
 * settings that change how the character preview is rendered, rather than the
 * character itself.
 */
export default function PreviewSettingsRow(): ReactElement {
  return (
    <Card>
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Settings2 className="w-5 h-5" />
          Preview Settings
        </CardTitle>
        <CardDescription className="text-xs text-muted-foreground mt-2">
          Advanced options for configuring the character preview:
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <AnimationSetting />
          <HeldItemSetting />
          <ViewportGridSetting />
          <AutoRotateSetting />
          <CharacterAppearanceActions />
        </div>
      </CardContent>
    </Card>
  );
}
