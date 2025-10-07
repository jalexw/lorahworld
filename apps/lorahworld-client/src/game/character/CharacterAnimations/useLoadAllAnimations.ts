"use client";

import { type CharacterAnimationClipId, type CharacterAnimationClipsStore, loadAllCharacterAnimationClips } from "@/game/character"
import { useEffect, useMemo } from "react"
import { useToast } from "@schemavaults/ui";
import useDebug from "@/hooks/useDebug";

export interface IUseLoadAllAnimationsSideEffectInputs {
  useSavedAnimationClipsState: () => CharacterAnimationClipsStore<CharacterAnimationClipId> | null;
  loadAllAnimations?: () => Promise<CharacterAnimationClipsStore<CharacterAnimationClipId>>;
  onLoadAnimations: (clips: CharacterAnimationClipsStore<CharacterAnimationClipId>) => void;
  showToastOnSuccess?: boolean;
}

function useLoadAllAnimationsSideEffect(
  {
    useSavedAnimationClipsState,
    loadAllAnimations = loadAllCharacterAnimationClips,
    onLoadAnimations,
    showToastOnSuccess = process.env.NODE_ENV === 'development' }: IUseLoadAllAnimationsSideEffectInputs
  ): void {
  const animations = useSavedAnimationClipsState();
  const animationsNotLoaded = useMemo(() => !animations, [animations]);
  const { toast } = useToast();
  const debug: boolean = useDebug();

  useEffect(() => {
    let cancelEffect: boolean = false;

    if (animationsNotLoaded) {
      function onLoadAnimationsHandler(clips: CharacterAnimationClipsStore<CharacterAnimationClipId>): void {
        if (cancelEffect) {
          return;
        }
        if (debug) {
          console.log("[onLoadAnimations] clips: ", clips);
        }
        if (showToastOnSuccess) {
          toast({
            title: `Successfully loaded ${clips.size} character animation clips!`
          });
        }

        onLoadAnimations(clips)
        return;
      }

      function onLoadAnimationsFailure(e: unknown): void {
        if (cancelEffect) {
          return;
        }
        console.error("Failed to load character animations: ", e);
        toast({
          variant: "destructive",
          title: "Failed to load character animations!"
        })
      }

      if (debug) {
        console.log("Attempting to load all character animation clips...")
      }

      loadAllAnimations().then(onLoadAnimationsHandler).catch(onLoadAnimationsFailure);

      return () => {
        cancelEffect = true;
      }
    }
  }, [animationsNotLoaded, toast, debug, onLoadAnimations])
}

export { useLoadAllAnimationsSideEffect, useLoadAllAnimationsSideEffect as useLoadAllAnimations, useLoadAllAnimationsSideEffect as default }
