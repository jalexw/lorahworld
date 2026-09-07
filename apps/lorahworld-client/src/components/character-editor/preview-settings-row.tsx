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
import { Grid3x3, Rotate3d, Settings2 } from "lucide-react";
import useShouldDisplayViewportGrid from "@/components/character-editor/hooks/useShouldDisplayViewportGrid";
import useIsPreviewRotating, {
  useSetIsPreviewRotating,
} from "@/components/character-editor/hooks/useIsPreviewRotating";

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
          <ViewportGridSetting />
          <AutoRotateSetting />
        </div>
      </CardContent>
    </Card>
  );
}
