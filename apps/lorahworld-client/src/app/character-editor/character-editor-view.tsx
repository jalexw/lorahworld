"use client"

import { type ReactElement, useCallback, useContext, useRef, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle, cn, useToast } from "@schemavaults/ui"
import { Button, Slider } from "@schemavaults/ui"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@schemavaults/ui"
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import { ColorPicker } from "./color-picker"
import { Download, RotateCcw, Palette, Shirt, User, Eye, Play, Loader2 } from "lucide-react"
import defaultConfig, { DefaultCharacterAppearance } from "@/lib/DefaultCharacterAppearance"
import { useRouter } from "next/navigation"
import dynamic from "next/dynamic"
import useDebug from "@/hooks/useDebug"
import CHARACTER_EDITOR_DESCRIPTION from "./description"
import CharacterEditorControlTabs from "./character-editor-control-tabs"
import useCharacterEditorConfig from "./useCharacterEditorConfig"
import useUpdateCharacterEditorConfig from "./useUpdateCharacterEditorConfig"
import useIsPreviewRotating, { useSetIsPreviewRotating } from "./useIsPreviewRotating"
import { previewAnimationIds } from "./preview-animation-ids"
import { CharacterEditorDispatchPreviewAnimationContext, CharacterEditorPreviewAnimationContext } from "./CharacterEditorPreviewAnimationContext"

const DynamicCharacterPreview = dynamic(() => import("./character-preview-scene").then(mod => mod.default), {
  ssr: false,
  loading: (): ReactElement => {
    return (
      <div className="w-full h-full flex justify-center items-center">
        <Loader2 className="w-12 h-12 animate-spin"/>
      </div>
    )
  }
})

function ToggleRotatingButton(): ReactElement {
  const isRotating = useIsPreviewRotating();
  const setIsRotating = useSetIsPreviewRotating();
  return (
    <Button variant="outline" size="sm" onClick={(e): void => {
      e.preventDefault();
      setIsRotating(r => !r)
    }}>
      <RotateCcw className="w-4 h-4 mr-2" />
      {isRotating ? "Stop" : "Rotate"}
    </Button>
  )
}

function ResetCharacterButton(): ReactElement {
  const { toast } = useToast();
  const setConfig = useUpdateCharacterEditorConfig();

  const resetCharacter = useCallback((): void => {
    setConfig(DefaultCharacterAppearance);
    toast({
      title: "Reset character to default appearance"
    });
  }, [setConfig])

  return (
    <Button variant="outline" size="sm" onClick={(e) => {
      e.preventDefault();
      resetCharacter();
    }}>
      Reset
    </Button>
  )
}

function ExportCharacterButton(): ReactElement {
  const config = useCharacterEditorConfig();

  const exportCharacter = useCallback(() => {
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
  }, [config])

  return (
    <Button size="sm" onClick={exportCharacter}>
      <Download className="w-4 h-4 mr-2" />
      Export JSON
    </Button>
  )
}

function SaveAndPlayButton(): ReactElement {
  const { toast } = useToast();
  const config = useCharacterEditorConfig();
  const router = useRouter();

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

  return (
    <Button size="sm" onClick={saveAndPlay}>
      <Play className="w-4 h-4 mr-2" />
      Save and play
    </Button>
  )
}


export function CharacterEditor(): ReactElement {
  const debug: boolean = useDebug();
  const animation: string | null = useContext(CharacterEditorPreviewAnimationContext);
  const setAnimation = useContext(CharacterEditorDispatchPreviewAnimationContext);

  if (debug) {
    console.log("[CharacterEditor] render()")
  }
  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6 text-center">
          <h1 className="text-4xl font-bold text-foreground mb-2 text-balance">Lorahworld Character Editor</h1>
          <p className="text-muted-foreground text-lg">{CHARACTER_EDITOR_DESCRIPTION}</p>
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
                    <ToggleRotatingButton />
                    <ResetCharacterButton />
                    <ExportCharacterButton />
                    <SaveAndPlayButton />
                  </div>
                </div>
                <div className="flex gap-2 mt-3">
                  <span className="text-sm font-medium flex items-center gap-2">
                    <Play className="w-4 h-4" />
                    Animations:
                  </span>
                  {previewAnimationIds.map((anim) => (
                    <Button
                      key={anim}
                      variant={animation === anim ? "default" : "outline"}
                      size="sm"
                      onClick={(e) => {
                        e.preventDefault();
                        setAnimation(anim)
                      }}
                      className="capitalize"
                    >
                      {anim}
                    </Button>
                  ))}
                </div>
              </CardHeader>
              <CardContent className="h-[500px] p-0 overflow-hidden">
                <DynamicCharacterPreview />
              </CardContent>
            </Card>
          </div>

          {/* Controls */}
          <CharacterEditorControlTabs />
        </div>
      </div>
    </div>
  )
}

export default CharacterEditor;
