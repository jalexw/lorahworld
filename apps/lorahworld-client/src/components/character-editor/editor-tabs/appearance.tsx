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
import ColorPicker from "../color-picker";
import DefaultCharacterAppearance from "@/lib/DefaultCharacterAppearance";
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import {
  EYE_COLOR_PRESETS,
  EYE_SIZE_RANGE,
  EYE_TYPE_OPTIONS,
  HAIR_COLOR_PRESETS,
  HEAD_SCALE_RANGE,
  SKIN_COLOR_PRESETS,
} from "@/lib/character-appearance-options";
import { HAIR_STYLES } from "@/game/character/CharacterModel/hair-style-registry";

export default function AppearanceTab(): ReactElement {
  const config = useCharacterEditorConfig();
  const dispatch = useUpdateCharacterEditorConfig();

  const skinColor: string =
    config.skinColor ?? DefaultCharacterAppearance.skinColor;
  const headScale: number =
    config.headScale ?? DefaultCharacterAppearance.headScale;
  const eyeSize: number = config.eyeSize ?? DefaultCharacterAppearance.eyeSize;
  const eyeColor: string =
    config.eyeColor ?? DefaultCharacterAppearance.eyeColor;
  const hairColor: string =
    config.hairColor ?? DefaultCharacterAppearance.hairColor;
  const eyeType: NonNullable<PlayerAppearanceDefinition["eyeType"]> =
    config.eyeType ?? DefaultCharacterAppearance.eyeType;
  const hairStyle: NonNullable<PlayerAppearanceDefinition["hairStyle"]> =
    config.hairStyle ?? DefaultCharacterAppearance.hairStyle;

  return (
    <TabsContent value="appearance" className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Appearance</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <label className="text-sm font-medium mb-2 block">Skin Color</label>
            <ColorPicker
              color={skinColor}
              onChange={(color) =>
                dispatch((config) => ({ ...config, skinColor: color }))
              }
              presets={[...SKIN_COLOR_PRESETS]}
            />
          </div>

          <div>
            <label className="text-sm font-medium mb-2 block">
              Head Size: {headScale.toFixed(1)}x
            </label>
            <Slider
              value={[headScale]}
              onValueChange={([value]) =>
                dispatch((config) => ({ ...config, headScale: value }))
              }
              min={HEAD_SCALE_RANGE.min}
              max={HEAD_SCALE_RANGE.max}
              step={HEAD_SCALE_RANGE.step}
              className="w-full"
            />
          </div>

          <div>
            <label className="text-sm font-medium mb-2 block">Eye Color</label>
            <ColorPicker
              color={eyeColor}
              onChange={(color: string) =>
                dispatch((config) => ({ ...config, eyeColor: color }))
              }
              presets={[...EYE_COLOR_PRESETS]}
            />
          </div>

          <div>
            <label className="text-sm font-medium mb-2 block">
              Eye Size: {eyeSize.toFixed(1)}x
            </label>
            <Slider
              value={[eyeSize]}
              onValueChange={([value]) =>
                dispatch((config) => ({ ...config, eyeSize: value }))
              }
              min={EYE_SIZE_RANGE.min}
              max={EYE_SIZE_RANGE.max}
              step={EYE_SIZE_RANGE.step}
              className="w-full"
            />
          </div>

          <div>
            <label className="text-sm font-medium mb-2 block">Eye Style</label>
            <div className="flex flex-wrap gap-2">
              {EYE_TYPE_OPTIONS.map((type) => (
                <Button
                  key={type}
                  variant={eyeType === type ? "default" : "outline"}
                  size="sm"
                  onClick={() =>
                    dispatch((config) => ({ ...config, eyeType: type }))
                  }
                  className="capitalize"
                >
                  {type}
                </Button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-sm font-medium mb-2 block">Hair Color</label>
            <ColorPicker
              color={hairColor}
              onChange={(color: string) =>
                dispatch((config) => ({ ...config, hairColor: color }))
              }
              presets={[...HAIR_COLOR_PRESETS]}
            />
          </div>

          <div>
            <label className="text-sm font-medium mb-2 block">Hair Style</label>
            <div className="grid grid-cols-2 gap-2">
              {HAIR_STYLES.map((style) => (
                <Button
                  key={style.id}
                  variant={hairStyle === style.id ? "default" : "outline"}
                  size="sm"
                  onClick={() =>
                    dispatch((config) => ({ ...config, hairStyle: style.id }))
                  }
                  title={style.description}
                >
                  {style.label}
                </Button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </TabsContent>
  );
}
