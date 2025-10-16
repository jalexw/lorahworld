import { useEffect, useMemo } from "react";
import useControlledPlayer, {
  useControlledPlayerContext,
} from "./useControlledPlayer";
import type ControlledPlayer from "@/lib/ControlledPlayer";
import useDebug from "@/hooks/useDebug";
import useGameLoadingState from "@/hooks/useGameLoadingState";

function useWillToLive() {
  const debug: boolean = useDebug();
  const controller = useControlledPlayerContext();
  const loading = useGameLoadingState();
  useEffect(() => {
    if (
      controller.current &&
      loading.characterController &&
      loading.connection &&
      !loading.join
    ) {
      const controlledPlayer: ControlledPlayer = controller.current;

      if (debug) {
        console.log(
          "[useWillToLive] Attempting to spawn myself... I want to live!",
        );
      }

      controlledPlayer.joinGame();
    }
  }, [
    controller,
    loading.characterController,
    loading.join,
    loading.connection,
  ]);
}

export { useWillToLive, useWillToLive as default };
