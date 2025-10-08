import usePlayerStore from "@/stores/usePlayerStore";
import { useEffect, useMemo } from "react";
import useControlledPlayer, { useControlledPlayerContext } from "./useControlledPlayer";
import type ControlledPlayer from "@/lib/ControlledPlayer";
import useDebug from "@/hooks/useDebug";
import useGameLoadingState from "@/hooks/useGameLoadingState";

function useWillToLive() {
  const debug: boolean = useDebug();
  const { localPlayer } = usePlayerStore();
  const localPlayerReady = useMemo(() => !!localPlayer, [localPlayer])
  const controller = useControlledPlayerContext();
  const loading = useGameLoadingState();
  useEffect(() => {
    if (!localPlayerReady && controller.current && loading.characterController) {
      const controlledPlayer: ControlledPlayer = controller.current;

      if (debug) {
        console.log("[useWillToLive] Attempting to spawn myself... I want to live!")
      }

      controlledPlayer.joinGame()
    }
  }, [loading.characterController, localPlayerReady])

}

export { useWillToLive, useWillToLive as default };