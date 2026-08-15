"use client";

import type { ReactElement } from "react";
import useCharacterEditorConfig from "@/components/character-editor/hooks/useCharacterEditorConfig";
import useUpdateCharacterEditorConfig from "@/components/character-editor/hooks/useUpdateCharacterEditorConfig";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Slider,
  TabsContent,
} from "@schemavaults/ui";
import DefaultCharacterAppearance from "@/lib/DefaultCharacterAppearance";
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import {
  BODY_TYPE_OPTIONS,
  CHARACTER_HEIGHT_RANGE,
} from "@/lib/character-appearance-options";

export default function BodyTab(): ReactElement {
  const config = useCharacterEditorConfig();
  const dispatch = useUpdateCharacterEditorConfig();

  const bodyType: NonNullable<PlayerAppearanceDefinition["bodyType"]> =
    config.bodyType ?? DefaultCharacterAppearance.bodyType;
  const height: number = config.height ?? DefaultCharacterAppearance.height;

  return (
    <TabsContent value="body" className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Body</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <label className="text-sm font-medium mb-2 block">Body Type</label>
            <div className="flex gap-2">
              {BODY_TYPE_OPTIONS.map((type) => (
                <Button
                  key={type}
                  variant={bodyType === type ? "default" : "outline"}
                  size="sm"
                  onClick={() =>
                    dispatch((config) => ({ ...config, bodyType: type }))
                  }
                  className="capitalize"
                >
                  {type}
                </Button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-sm font-medium mb-2 block">
              Height: {height.toFixed(2)}x
            </label>
            <Slider
              value={[height]}
              onValueChange={([value]) =>
                dispatch((config) => ({ ...config, height: value }))
              }
              min={CHARACTER_HEIGHT_RANGE.min}
              max={CHARACTER_HEIGHT_RANGE.max}
              step={CHARACTER_HEIGHT_RANGE.step}
              className="w-full"
            />
          </div>
        </CardContent>
      </Card>
    </TabsContent>
  );
}
