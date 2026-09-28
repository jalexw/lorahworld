"use client";

import type { ReactElement } from "react";

import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Slider,
  TabsContent,
} from "@schemavaults/ui";
import ColorPicker from "@/components/character-editor/color-picker";
import useCharacterEditorConfig from "@/components/character-editor/hooks/useCharacterEditorConfig";
import useUpdateCharacterEditorConfig from "@/components/character-editor/hooks/useUpdateCharacterEditorConfig";
import { useSetPreviewEquipmentSelection } from "@/components/character-editor/hooks/usePreviewEquipment";
import { createDefaultPreviewEquipmentSelection } from "@/components/character-editor/preview-equipment";
import DefaultCharacterAppearance from "@/lib/DefaultCharacterAppearance";
import {
  BODY_SCALE_RANGE,
  PANTS_COLOR_PRESETS,
  SHIRT_COLOR_PRESETS,
  SHOE_COLOR_PRESETS,
} from "@/lib/character-appearance-options";
import TryOnSlot from "./try-on-slot";

/**
 * The "Outfit" tab: the character's *default* outfit colours — what the
 * basic clothes granted on their first join are dyed (what they actually
 * wear in the world afterwards comes from their equipment) — and a dress-up
 * section that previews any wearable item in any slot on the character.
 */
export default function ClothingTab(): ReactElement {
  const config = useCharacterEditorConfig();
  const dispatch = useUpdateCharacterEditorConfig();
  const setPreviewEquipment = useSetPreviewEquipmentSelection();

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
          <CardTitle className="text-lg">Default Outfit Colors</CardTitle>
          <CardDescription>
            The colours of the plain clothes your character starts in. In the
            world you wear whatever you equip from your inventory.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <label className="text-sm font-medium mb-2 block">
              Default Shirt Color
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
              Default Pants Color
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
            <label className="text-sm font-medium mb-2 block">
              Default Shoe Color
            </label>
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

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Try On</CardTitle>
          <CardDescription>
            Dress the preview in any piece of clothing to see how it looks.
            Only the preview changes — equip items in the game to wear them.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <TryOnSlot slot="head" dyePresets={SHIRT_COLOR_PRESETS} />
          <TryOnSlot slot="torso" dyePresets={SHIRT_COLOR_PRESETS} />
          <TryOnSlot slot="legs" dyePresets={PANTS_COLOR_PRESETS} />
          <TryOnSlot slot="feet" dyePresets={SHOE_COLOR_PRESETS} />
          <Button
            variant="outline"
            size="sm"
            onClick={(): void => {
              setPreviewEquipment(createDefaultPreviewEquipmentSelection());
            }}
          >
            Back to the starter outfit
          </Button>
        </CardContent>
      </Card>
    </TabsContent>
  );
}
