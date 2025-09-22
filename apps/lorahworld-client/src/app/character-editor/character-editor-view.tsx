"use client"

import { useState } from "react"
import { Canvas } from "@react-three/fiber"
import { OrbitControls, Environment } from "@react-three/drei"
import { Card, CardContent, CardHeader, CardTitle, cn, useToast } from "@schemavaults/ui"
import { Button, Slider } from "@schemavaults/ui"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@schemavaults/ui"
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import { ColorPicker } from "./color-picker"
import { Download, RotateCcw, Palette, Shirt, User, Eye, Play } from "lucide-react"
import { Character } from "@/game"
import defaultConfig, { DefaultCharacterAppearance } from "@/lib/DefaultCharacterAppearance"
import { useRouter } from "next/navigation"
import Position from "@/lib/Position"

export function CharacterEditor() {
  const router = useRouter();

  const [config, setConfig] = useState<PlayerAppearanceDefinition>(defaultConfig)
  const [isRotating, setIsRotating] = useState(true)
  const [animation, setAnimation] = useState<"idle" | "walking" | "jumping">("idle")

  const { toast } = useToast();

  const updateConfig = (updates: Partial<PlayerAppearanceDefinition>) => {
    setConfig((prev) => ({ ...prev, ...updates }))
  }

  const resetCharacter = () => {
    setConfig(defaultConfig)
  }

  const exportCharacter = () => {
    const jsonData = JSON.stringify(config, null, 2)
    const blob = new Blob([jsonData], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "character-config.json"
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const saveCharacter = (save: (blob: string) => void): void => {
    const jsonData: string = JSON.stringify(config)
    save(jsonData);
    toast({
      title: "Successfully saved character!",
      description: "Your appearance should change next time you join a game!"
    })
  }

  const saveAndPlay = (): void => {
    saveCharacter((blob: string) => window.localStorage.setItem('character-appearance', blob))
    router.push("/")
  }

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
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6 text-center">
          <h1 className="text-4xl font-bold text-foreground mb-2 text-balance">Lorahworld Character Editor</h1>
          <p className="text-muted-foreground text-lg">Create your perfect character with real-time 3D preview</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 3D Preview */}
          <div className="lg:col-span-2">
            <Card className="h-[600px]">
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <User className="w-5 h-5" />
                    Character Preview
                  </CardTitle>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => setIsRotating(!isRotating)}>
                      <RotateCcw className="w-4 h-4 mr-2" />
                      {isRotating ? "Stop" : "Rotate"}
                    </Button>
                    <Button variant="outline" size="sm" onClick={resetCharacter}>
                      Reset
                    </Button>
                    <Button size="sm" onClick={exportCharacter}>
                      <Download className="w-4 h-4 mr-2" />
                      Export JSON
                    </Button>
                    <Button size="sm" onClick={saveAndPlay}>
                      <Play className="w-4 h-4 mr-2" />
                      Save and play
                    </Button>
                  </div>
                </div>
                <div className="flex gap-2 mt-3">
                  <span className="text-sm font-medium flex items-center gap-2">
                    <Play className="w-4 h-4" />
                    Animations:
                  </span>
                  {(["idle", "walking", "jumping"] as const).map((anim) => (
                    <Button
                      key={anim}
                      variant={animation === anim ? "default" : "outline"}
                      size="sm"
                      onClick={() => setAnimation(anim)}
                      className="capitalize"
                    >
                      {anim}
                    </Button>
                  ))}
                </div>
              </CardHeader>
              <CardContent className="h-[500px] p-0">
                <Canvas camera={{ position: [0, 0, 5], fov: 50 }}>
                  <ambientLight intensity={0.6} />
                  <directionalLight position={[10, 10, 5]} intensity={1} />
                  <Character config={config} isRotating={isRotating} animation={animation} useCharacterPosition={() => new Position(0, 0, -1)} />
                  <OrbitControls enablePan={false} enableZoom={true} />
                  <Environment preset="studio" />
                </Canvas>
              </CardContent>
            </Card>
          </div>

          {/* Controls */}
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
        </div>
      </div>
    </div>
  )
}

export default CharacterEditor;
