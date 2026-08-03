"use client";

import dynamic from "next/dynamic";
import { type ReactElement, useCallback } from "react";
import useCharacterEditorConfig from "@/components/character-editor/hooks/useCharacterEditorConfig";
import useIsPreviewRotating, {
  useSetIsPreviewRotating,
} from "@/components/character-editor/hooks/useIsPreviewRotating";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  useToast,
  Button,
} from "@schemavaults/ui";
import { Download, RotateCcw, User, Play } from "lucide-react";
import DefaultCharacterAppearance from "@/lib/DefaultCharacterAppearance";
import { useRouter } from "next/navigation";
import {
  useAvailableCharacterPreviewAnimations,
  useSetAvailableCharacterPreviewAnimations,
} from "@/components/character-editor/hooks/useAvailableCharacterPreviewAnimationsStore";
import PreviewAnimationSelector from "./PreviewAnimationSelector";
import CharacterPreviewLoadingFallback from "./CharacterPreviewLoadingFallback";
import { useLoadAllAnimations } from "@/game/character/CharacterAnimations";
import useDebug from "@/hooks/useDebug";
import useResetCharacterAppearance from "@/components/character-editor/hooks/useResetCharacterAppearance";
import useSavedCharacterAppearanceStore from "@/hooks/useSavedCharacterAppearanceStore";
import useSelectedCharacterStore from "@/hooks/useSelectedCharacterStore";
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import useGameServerConnectionRef from "@/hooks/useGameServerConnectionRef";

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
  const resetCharacter = useResetCharacterAppearance();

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
  const config: PlayerAppearanceDefinition = useCharacterEditorConfig();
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

export interface SaveAndPlayButtoProps {
  resumeHref: string;
}

function SaveAndPlayButton({ resumeHref }: SaveAndPlayButtoProps): ReactElement {
  const { toast } = useToast();
  const config: PlayerAppearanceDefinition = useCharacterEditorConfig();
  const router = useRouter();
  const debug: boolean = useDebug();
  const { saveAppearanceToLocalStorage } = useSavedCharacterAppearanceStore();
  const { character: selectedCharacter, selectCharacter } =
    useSelectedCharacterStore();
  const connectionRef = useGameServerConnectionRef();

  const saveAndPlay = (): void => {
    if (!connectionRef.current) {
      toast({
        title: "Game server connection not ready!",
        variant: "destructive"
      });
      return;
    }
    const connection = connectionRef.current;
    if (selectedCharacter) {
      // Persist the appearance to the selected character server-side, and
      // update the local selection optimistically (the characterUpdated ack
      // re-syncs it from the server).
      connection.updateCharacterAppearance({
        type: "updateCharacterAppearance",
        character_id: selectedCharacter.character_id,
        appearance: config,
      });
      selectCharacter({ ...selectedCharacter, appearance: config });
    }
    // Always keep the local draft: it seeds the appearance of new characters.
    saveAppearanceToLocalStorage(config);
    if (debug) {
      console.log("Saved character config:", config);
    }
    toast({
      title: selectedCharacter
        ? `Saved appearance for '${selectedCharacter.name}'!`
        : "Saved appearance draft!",
      description: selectedCharacter
        ? "Your appearance should change next time you join a game!"
        : "New characters you create will start with this appearance!",
    });
    router.push(resumeHref);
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

export interface CharacterPreviewViewProps {
  resumeHref: string;
}

function CharacterPreviewView({ resumeHref }: CharacterPreviewViewProps): ReactElement {
  const setClips = useSetAvailableCharacterPreviewAnimations();

  // Side effect to load clips to animate character
  useLoadAllAnimations({
    onLoadAnimations: setClips,
    useSavedAnimationClipsState: useAvailableCharacterPreviewAnimations,
    showToastOnSuccess: process.env.NODE_ENV === "development",
  });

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
              <SaveAndPlayButton resumeHref={resumeHref} />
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
