"use client";

import type { ReactElement } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Button,
  TabsContent,
} from "@schemavaults/ui";
import useCharacterEditorConfig from "@/components/character-editor/hooks/useCharacterEditorConfig";
import useUpdateCharacterEditorConfig from "@/components/character-editor/hooks/useUpdateCharacterEditorConfig";

export default function ExtrasTab(): ReactElement {
  const config = useCharacterEditorConfig();
  const dispatch = useUpdateCharacterEditorConfig();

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
    </TabsContent>
  );
}
