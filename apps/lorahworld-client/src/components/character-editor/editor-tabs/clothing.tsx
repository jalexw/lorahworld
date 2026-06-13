"use client";

import type { ReactElement } from "react";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Slider,
  TabsContent,
} from "@schemavaults/ui";
import ColorPicker from "@/components/character-editor/color-picker";
import useCharacterEditorConfig from "@/components/character-editor/hooks/useCharacterEditorConfig";
import useUpdateCharacterEditorConfig from "@/components/character-editor/hooks/useUpdateCharacterEditorConfig";
import DefaultCharacterAppearance from "@/lib/DefaultCharacterAppearance";

export default function ClothingTab(): ReactElement {
  const config = useCharacterEditorConfig();
  const dispatch = useUpdateCharacterEditorConfig();

  const bodyScale: number =
    config.bodyScale ?? DefaultCharacterAppearance.bodyScale;

  const shirtColor: string =
    config.shirtColor ?? DefaultCharacterAppearance.shirtColor;
  const pantsColor: string =
    config.pantsColor ?? DefaultCharacterAppearance.pantsColor;
  const shoeColor: string =
    config.shoeColor ?? DefaultCharacterAppearance.shoeColor;

  return (
    <TabsContent value="clothing" className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Clothing</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <label className="text-sm font-medium mb-2 block">
              Shirt Color
            </label>
            <ColorPicker
              color={shirtColor}
              onChange={(color: string) =>
                dispatch((config) => ({ ...config, shirtColor: color }))
              }
              presets={["#ef4444", "#3b82f6", "#10b981", "#f59e0b", "#8b5cf6"]}
            />
          </div>

          <div>
            <label className="text-sm font-medium mb-2 block">
              Pants Color
            </label>
            <ColorPicker
              color={pantsColor}
              onChange={(color: string) =>
                dispatch((config) => ({
                  ...config,
                  pantsColor: color,
                }))
              }
              presets={["#3b82f6", "#1f2937", "#8b4513", "#10b981", "#6b7280"]}
            />
          </div>

          <div>
            <label className="text-sm font-medium mb-2 block">Shoe Color</label>
            <ColorPicker
              color={shoeColor}
              onChange={(color) =>
                dispatch((config) => ({ ...config, shoeColor: color }))
              }
              presets={["#1f2937", "#8b4513", "#dc2626", "#ffffff", "#6b7280"]}
            />
          </div>

          <div>
            <label className="text-sm font-medium mb-2 block">
              Body Size: {bodyScale.toFixed(1)}x
            </label>
            <Slider
              value={[bodyScale]}
              onValueChange={([value]) =>
                dispatch((config) => ({ ...config, bodyScale: value }))
              }
              min={0.7}
              max={1.3}
              step={0.1}
              className="w-full"
            />
          </div>
        </CardContent>
      </Card>
    </TabsContent>
  );
}
