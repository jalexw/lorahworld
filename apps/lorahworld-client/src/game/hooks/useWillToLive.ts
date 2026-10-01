import { useEffect } from "react";
import useControlledPlayer from "./useControlledPlayer";
import type ControlledPlayer from "@/lib/ControlledPlayer";
import useDebug from "@/hooks/useDebug";
import useGameLoadingState from "@/hooks/useGameLoadingState";

function useWillToLive() {
  const debug: boolean = useDebug();
  const controlledPlayer: ControlledPlayer = useControlledPlayer();
  const loading = useGameLoadingState();
  useEffect(() => {
    if (
      loading.characterController &&
      loading.connection &&
      !loading.join
    ) {
      if (debug) {
        console.log(
          "[useWillToLive] Attempting to spawn myself... I want to live!",
        );
      }

      controlledPlayer.joinGame();
    }
  }, [
    controlledPlayer,
    loading.characterController,
    loading.join,
    loading.connection,
  ]);
}

export { useWillToLive, useWillToLive as default };
