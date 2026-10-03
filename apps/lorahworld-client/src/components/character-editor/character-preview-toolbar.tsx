"use client";

import type { ReactElement } from "react";
import {
  Toolbar,
  ToolbarGroup,
  ToolbarSeparator,
  ToolbarSpacer,
  ToolbarToggle,
} from "@schemavaults/ui";
import { Grid3x3, Rotate3d } from "lucide-react";
import useShouldDisplayViewportGrid from "@/components/character-editor/hooks/useShouldDisplayViewportGrid";
import useIsPreviewRotating, {
  useSetIsPreviewRotating,
} from "@/components/character-editor/hooks/useIsPreviewRotating";
import PreviewAnimationSelector from "./PreviewAnimationSelector";
import PreviewAnimationReplayButton from "./PreviewAnimationReplayButton";
import PreviewItemSelector from "./PreviewItemSelector";
import PreviewToolbarTooltip from "./PreviewToolbarTooltip";

/** A switched-on toggle is filled gold, like the editor's selected buttons. */
const PRESSED_TOGGLE_CLASS_NAME =
  "data-[pressed=true]:bg-primary data-[pressed=true]:text-primary-foreground";

function ViewportGridToggle(): ReactElement {
  const { showViewportGrid, setShowViewportGrid } =
    useShouldDisplayViewportGrid();

  return (
    <PreviewToolbarTooltip label={showViewportGrid ? "Hide grid" : "Show grid"}>
      <ToolbarToggle
        aria-label="Grid"
        className={PRESSED_TOGGLE_CLASS_NAME}
        pressed={showViewportGrid}
        onPressedChange={setShowViewportGrid}
      >
        <Grid3x3 aria-hidden="true" />
      </ToolbarToggle>
    </PreviewToolbarTooltip>
  );
}

function AutoRotateToggle(): ReactElement {
  const isRotating: boolean = useIsPreviewRotating();
  const setIsRotating = useSetIsPreviewRotating();

  return (
    <PreviewToolbarTooltip
      label={isRotating ? "Stop auto-rotate" : "Auto-rotate"}
    >
      <ToolbarToggle
        aria-label="Auto-rotate"
        className={PRESSED_TOGGLE_CLASS_NAME}
        pressed={isRotating}
        onPressedChange={setIsRotating}
      >
        <Rotate3d aria-hidden="true" />
      </ToolbarToggle>
    </PreviewToolbarTooltip>
  );
}

/**
 * The strip along the bottom of the character preview holding the settings
 * that change how the preview is rendered rather than the character itself:
 * the animation clip (plus a replay button for one-shot clips), the held item,
 * and the grid and auto-rotate toggles. Each control is labelled by a tooltip.
 */
export default function CharacterPreviewToolbar(): ReactElement {
  return (
    <Toolbar
      aria-label="Preview settings"
      variant="ghost"
      className="flex-wrap gap-2 border-t border-border px-3 py-2"
    >
      <ToolbarGroup className="gap-1">
        <PreviewAnimationSelector />
        <PreviewAnimationReplayButton />
      </ToolbarGroup>
      {/* On a narrow screen the toolbar wraps here instead */}
      <ToolbarSeparator className="hidden sm:block" />
      <PreviewItemSelector />
      <ToolbarSpacer />
      <ToolbarGroup className="gap-1">
        <ViewportGridToggle />
        <AutoRotateToggle />
      </ToolbarGroup>
    </Toolbar>
  );
}
