"use client";

import dynamic from "next/dynamic";
import { type ReactElement, useCallback, useContext } from "react";
import useCharacterEditorConfig from "./useCharacterEditorConfig";
import useUpdateCharacterEditorConfig from "./useUpdateCharacterEditorConfig";
import useIsPreviewRotating, {
  useSetIsPreviewRotating,
} from "./useIsPreviewRotating";
import {
  CharacterEditorDispatchPreviewAnimationContext,
  CharacterEditorPreviewAnimationContext,
} from "./CharacterEditorPreviewAnimationContext";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  cn,
  useToast,
  Button,
} from "@schemavaults/ui";
import { Download, RotateCcw, User, Play } from "lucide-react";
import DefaultCharacterAppearance from "@/lib/DefaultCharacterAppearance";
import { useRouter } from "next/navigation";
import {
  useAvailableCharacterPreviewAnimations,
  useSetAvailableCharacterPreviewAnimations,
} from "./useAvailableCharacterPreviewAnimationsStore";
import PreviewAnimationSelector from "./PreviewAnimationSelector";
import CharacterPreviewLoadingFallback from "./CharacterPreviewLoadingFallback";
import { useLoadAllPreviewAnimations } from "@/game/character/CharacterAnimations";
import useDebug from "@/hooks/useDebug";

const DynamicCharacterPreview = dynamic(
  () => import("./character-preview-scene").then((mod) => mod.default),
  {
    ssr: false,
    loading: (): ReactElement => {
      return (
        <CharacterPreviewLoadingFallback message="Loading JavaScript for character preview..." />
      );
    },
  },
);

function ToggleRotatingButton(): ReactElement {
  const isRotating = useIsPreviewRotating();
  const setIsRotating = useSetIsPreviewRotating();
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={(e): void => {
        e.preventDefault();
        setIsRotating((r) => !r);
      }}
    >
      <RotateCcw className="w-4 h-4 mr-2" />
      {isRotating ? "Stop" : "Rotate"}
    </Button>
  );
}

function ResetCharacterButton(): ReactElement {
  const { toast } = useToast();
  const setConfig = useUpdateCharacterEditorConfig();

  const resetCharacter = useCallback((): void => {
    setConfig(DefaultCharacterAppearance);
    toast({
      title: "Reset character to default appearance",
    });
  }, [setConfig]);

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={(e) => {
        e.preventDefault();
        resetCharacter();
      }}
    >
      Reset
    </Button>
  );
}

function ExportCharacterButton(): ReactElement {
  const config = useCharacterEditorConfig();
  const exportCharacter = useCallback(() => {
    const jsonData = JSON.stringify(config, null, 2);
    const blob = new Blob([jsonData], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "character-config.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [config]);

  return (
    <Button size="sm" onClick={exportCharacter}>
      <Download className="w-4 h-4 mr-2" />
      Export JSON
    </Button>
  );
}

function SaveAndPlayButton(): ReactElement {
  const { toast } = useToast();
  const config = useCharacterEditorConfig();
  const router = useRouter();
  const debug: boolean = useDebug();

  const saveCharacter = (save: (blob: string) => void): void => {
    const jsonData: string = JSON.stringify(config);
    save(jsonData);
    if (debug) {
      console.log("Saved character config:", jsonData);
    }
    toast({
      title: "Successfully saved character!",
      description: "Your appearance should change next time you join a game!",
    });
    return;
  };

  const saveAndPlay = (): void => {
    saveCharacter((blob: string) =>
      window.localStorage.setItem("character-appearance", blob),
    );
    router.push("/");
    return;
  };

  return (
    <Button size="sm" onClick={saveAndPlay}>
      <Play className="w-4 h-4 mr-2" />
      Save and play
    </Button>
  );
}

function PreviewAnimationSelectorButtons(): ReactElement {
  return (
    <div className="flex gap-2 mt-3">
      <span className="text-sm font-medium flex items-center gap-2">
        <Play className="w-4 h-4" />
        Animations:
      </span>
      <PreviewAnimationSelector />
    </div>
  );
}

function CharacterPreviewView(): ReactElement {
  const setClips = useSetAvailableCharacterPreviewAnimations();

  // Side effect to load clips to animate character
  useLoadAllPreviewAnimations({ onLoadAnimations: setClips });

  return (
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
          <PreviewAnimationSelectorButtons />
        </CardHeader>
        <CardContent className="h-[500px] p-0 overflow-hidden">
          <DynamicCharacterPreview />
        </CardContent>
      </Card>
    </div>
  );
}

export default CharacterPreviewView;
