"use client";

import { useCallback, type ReactElement } from "react";

import { Button, Slider } from "@schemavaults/ui"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@schemavaults/ui"
import { Palette, Shirt, Eye } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle, cn } from "@schemavaults/ui"
import ColorPicker from "./color-picker";
import DefaultCharacterAppearance from "@/lib/DefaultCharacterAppearance";
import useCharacterEditorConfig from "./useCharacterEditorConfig";
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import useUpdateCharacterEditorConfig from "./useUpdateCharacterEditorConfig";


function CharacterEditorControlTabs(): ReactElement {
  const config = useCharacterEditorConfig();
  const dispatch = useUpdateCharacterEditorConfig();
  const updateConfig = useCallback((updates: Partial<PlayerAppearanceDefinition>) => {
    dispatch((prev) => ({ ...prev, ...updates }))
  }, [dispatch])

  const bodyScale: number = config.bodyScale ?? DefaultCharacterAppearance.bodyScale;
  const skinColor: string = config.skinColor ?? DefaultCharacterAppearance.skinColor;
  const headScale: number = config.headScale ?? DefaultCharacterAppearance.headScale;
  const eyeSize: number = config.eyeSize ?? DefaultCharacterAppearance.eyeSize;
  const eyeColor: string = config.eyeColor ?? DefaultCharacterAppearance.eyeColor;
  const hairColor: string = config.hairColor ?? DefaultCharacterAppearance.hairColor;
  const eyeType: NonNullable<PlayerAppearanceDefinition['eyeType']> = config.eyeType ?? DefaultCharacterAppearance.eyeType;

  const shirtColor: string = config.shirtColor ?? DefaultCharacterAppearance.shirtColor;
  const pantsColor: string = config.pantsColor ?? DefaultCharacterAppearance.pantsColor;
  const shoeColor: string = config.shoeColor ?? DefaultCharacterAppearance.shoeColor

  return (
    <div className="space-y-4">
      <Tabs defaultValue="appearance" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="appearance" className={cn("flex items-center gap-1 p-2", "hover:bg-gray-200")}>
            <Palette className="w-4 h-4" />
            <span className="hidden sm:inline">Face</span>
          </TabsTrigger>
          <TabsTrigger value="clothing" className={cn("flex items-center gap-1 p-2", "hover:bg-gray-200")}>
            <Shirt className="w-4 h-4" />
            <span className="hidden sm:inline">Outfit</span>
          </TabsTrigger>
          <TabsTrigger value="accessories" className={cn("flex items-center gap-1 p-2", "hover:bg-gray-200")}>
            <Eye className="w-4 h-4" />
            <span className="hidden sm:inline">Extra</span>
          </TabsTrigger>
        </TabsList>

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
                  onChange={(color) => updateConfig({ skinColor: color })}
                  presets={["#fdbcb4", "#f3d5ab", "#ddb896", "#ba9882", "#8d5524"]}
                />
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">
                  Head Size: {headScale.toFixed(1)}x
                </label>
                <Slider
                  value={[headScale]}
                  onValueChange={([value]) => updateConfig({ headScale: value })}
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
                  onChange={(color) => updateConfig({ eyeColor: color })}
                  presets={["#3b82f6", "#10b981", "#8b5cf6", "#f59e0b", "#ef4444"]}
                />
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">Eye Size: {eyeSize.toFixed(1)}x</label>
                <Slider
                  value={[eyeSize]}
                  onValueChange={([value]) => updateConfig({ eyeSize: value })}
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
                      onClick={() => updateConfig({ eyeType: type })}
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
                  onChange={(color) => updateConfig({ hairColor: color })}
                  presets={["#8b4513", "#000000", "#fbbf24", "#ef4444", "#8b5cf6"]}
                />
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">Hair Style</label>
                <div className="grid grid-cols-2 gap-2">
                  {(["short", "long", "spiky", "curly"] as const).map((style) => (
                    <Button
                      key={style}
                      variant={config.hairStyle === style ? "default" : "outline"}
                      size="sm"
                      onClick={() => updateConfig({ hairStyle: style })}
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

        <TabsContent value="clothing" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Clothing</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <label className="text-sm font-medium mb-2 block">Shirt Color</label>
                <ColorPicker
                  color={shirtColor}
                  onChange={(color) => updateConfig({ shirtColor: color })}
                  presets={["#ef4444", "#3b82f6", "#10b981", "#f59e0b", "#8b5cf6"]}
                />
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">Pants Color</label>
                <ColorPicker
                  color={pantsColor}
                  onChange={(color) => updateConfig({ pantsColor: color })}
                  presets={["#3b82f6", "#1f2937", "#8b4513", "#10b981", "#6b7280"]}
                />
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">Shoe Color</label>
                <ColorPicker
                  color={shoeColor}
                  onChange={(color) => updateConfig({ shoeColor: color })}
                  presets={["#1f2937", "#8b4513", "#dc2626", "#ffffff", "#6b7280"]}
                />
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">
                  Body Size: {bodyScale.toFixed(1)}x
                </label>
                <Slider
                  value={[bodyScale]}
                  onValueChange={([value]) => updateConfig({ bodyScale: value })}
                  min={0.7}
                  max={1.3}
                  step={0.1}
                  className="w-full"
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="accessories" className="space-y-4">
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
                  onClick={() => updateConfig({ hasGlasses: !config.hasGlasses })}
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
        </TabsContent>
      </Tabs>
    </div>
  )
}

export default CharacterEditorControlTabs
