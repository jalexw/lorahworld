"use client";

import type { ReactElement } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Button,
  CardDescription,
  TabsContent,
} from "@schemavaults/ui";
import useCharacterEditorConfig from "@/components/character-editor/hooks/useCharacterEditorConfig";
import useUpdateCharacterEditorConfig from "@/components/character-editor/hooks/useUpdateCharacterEditorConfig";
import useShouldDisplayViewportGrid from "@/components/character-editor/hooks/useShouldDisplayViewportGrid";

export default function ExtrasTab(): ReactElement {
  const config = useCharacterEditorConfig();
  const dispatch = useUpdateCharacterEditorConfig();
  const grid = useShouldDisplayViewportGrid();

  return (
    <TabsContent value="extra" className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Accessories</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium">Glasses</label>
            <Button
              variant={config.hasGlasses ? "default" : "outline"}
              size="sm"
              onClick={() =>
                dispatch((config) => ({
                  ...config,
                  hasGlasses: !config.hasGlasses,
                }))
              }
            >
              {config.hasGlasses ? "Remove" : "Add"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Character Data</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="bg-muted p-3 rounded-md">
            <pre className="text-xs text-muted-foreground overflow-auto max-h-32">
              {JSON.stringify(config, null, 2)}
            </pre>
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            This JSON data represents your character configuration
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Preview Options</CardTitle>
          <CardDescription className="text-xs text-muted-foreground mt-2">
            <p>Advanced options for configuring the character preview:</p>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col justify-start items-stretch">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium">Grid</label>
              <Button
                variant={grid.showViewportGrid ? "default" : "outline"}
                size="sm"
                onClick={() => {
                  grid.setShowViewportGrid(!grid.showViewportGrid);
                }}
              >
                {grid.showViewportGrid ? "Hide Grid" : "Show Grid"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </TabsContent>
  );
}
