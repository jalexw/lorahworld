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
import {
  validHairTypes,
  type PlayerAppearanceDefinition,
} from "@lorahworld/common/player";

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
              presets={["#fdbcb4", "#f3d5ab", "#ddb896", "#ba9882", "#8d5524"]}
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
              min={0.8}
              max={1.5}
              step={0.1}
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
              presets={["#3b82f6", "#10b981", "#8b5cf6", "#f59e0b", "#ef4444"]}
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
              min={0.5}
              max={1.5}
              step={0.1}
              className="w-full"
            />
          </div>

          <div>
            <label className="text-sm font-medium mb-2 block">Eye Style</label>
            <div className="flex gap-2">
              {(["round", "oval", "star"] as const).map((type) => (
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
              presets={["#8b4513", "#000000", "#fbbf24", "#ef4444", "#8b5cf6"]}
            />
          </div>

          <div>
            <label className="text-sm font-medium mb-2 block">Hair Style</label>
            <div className="grid grid-cols-2 gap-2">
              {validHairTypes.map((style) => (
                <Button
                  key={style}
                  variant={config.hairStyle === style ? "default" : "outline"}
                  size="sm"
                  onClick={() =>
                    dispatch((config) => ({ ...config, hairStyle: style }))
                  }
                  className="capitalize"
                >
                  {style}
                </Button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </TabsContent>
  );
}
