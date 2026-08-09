"use client";

import dynamic from "next/dynamic";
import type { ReactElement } from "react";
import useCharacterEditorConfig from "@/components/character-editor/hooks/useCharacterEditorConfig";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  useToast,
  Button,
} from "@schemavaults/ui";
import { User, Play, Hand } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useAvailableCharacterPreviewAnimations,
  useSetAvailableCharacterPreviewAnimations,
} from "@/components/character-editor/hooks/useAvailableCharacterPreviewAnimationsStore";
import PreviewAnimationSelector from "./PreviewAnimationSelector";
import PreviewAnimationReplayButton from "./PreviewAnimationReplayButton";
import PreviewItemSelector from "./PreviewItemSelector";
import CharacterPreviewLoadingFallback from "./CharacterPreviewLoadingFallback";
import { useLoadAllAnimations } from "@/game/character/CharacterAnimations";
import useDebug from "@/hooks/useDebug";
import useResetCharacterAppearance from "@/components/character-editor/hooks/useResetCharacterAppearance";
import useSavedCharacterAppearanceStore from "@/hooks/useSavedCharacterAppearanceStore";
import useSelectedCharacterStore from "@/hooks/useSelectedCharacterStore";
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import useGameServerConnectionRef from "@/hooks/useGameServerConnectionRef";
import useCharacterEditorMode from "@/components/character-editor/hooks/useCharacterEditorMode";
import type { CharacterEditorMode } from "@/components/character-editor/CharacterEditorMode";
import RandomizeCharacterAppearanceButton from "./RandomizeCharacterAppearanceButton";
import ResetCharacterAppearanceToDefaultButton from "./ResetCharacterAppearanceToDefaultButton";
import CharacterHeadshotPreview from "./character-headshot-preview";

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
    <div className="flex flex-wrap gap-2 mt-3">
      <span className="text-sm font-medium flex items-center gap-2">
        <Play className="w-4 h-4" />
        Animations:
      </span>
      <PreviewAnimationSelector />
      <PreviewAnimationReplayButton />
      <span className="text-sm font-medium flex items-center gap-2">
        <Hand className="w-4 h-4" />
        Held item:
      </span>
      <PreviewItemSelector />
    </div>
  );
}

export interface CharacterPreviewViewProps {
  resumeHref: string;
}

function CharacterPreviewView({ resumeHref }: CharacterPreviewViewProps): ReactElement {
  const setClips = useSetAvailableCharacterPreviewAnimations();
  const mode: CharacterEditorMode = useCharacterEditorMode();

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
            <div className="flex flex-wrap justify-end gap-2">
              <RandomizeCharacterAppearanceButton />
              <ResetCharacterAppearanceToDefaultButton />
              {/* Saving needs a game server connection, which the offline
                  editor deliberately does not have. */}
              {mode === "online" && (
                <SaveAndPlayButton resumeHref={resumeHref} />
              )}
            </div>
          </div>
          <PreviewAnimationSelectorButtons />
        </CardHeader>
        <CardContent className="relative h-[500px] p-0 overflow-hidden">
          <CharacterHeadshotPreview />
          <DynamicCharacterPreview />
        </CardContent>
      </Card>
    </div>
  );
}

export default CharacterPreviewView;
