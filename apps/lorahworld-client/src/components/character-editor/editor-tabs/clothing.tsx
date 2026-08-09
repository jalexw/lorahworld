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
import {
  BODY_SCALE_RANGE,
  PANTS_COLOR_PRESETS,
  SHIRT_COLOR_PRESETS,
  SHOE_COLOR_PRESETS,
} from "@/lib/character-appearance-options";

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
              presets={[...SHIRT_COLOR_PRESETS]}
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
              presets={[...PANTS_COLOR_PRESETS]}
            />
          </div>

          <div>
            <label className="text-sm font-medium mb-2 block">Shoe Color</label>
            <ColorPicker
              color={shoeColor}
              onChange={(color) =>
                dispatch((config) => ({ ...config, shoeColor: color }))
              }
              presets={[...SHOE_COLOR_PRESETS]}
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
              min={BODY_SCALE_RANGE.min}
              max={BODY_SCALE_RANGE.max}
              step={BODY_SCALE_RANGE.step}
              className="w-full"
            />
          </div>
        </CardContent>
      </Card>
    </TabsContent>
  );
}
