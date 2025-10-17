"use client";

import useUsername from "@/hooks/useUsername";
import type { ReactElement, ReactNode } from "react";
import useLocalPlayerPosition from "@/game/hooks/useLocalPlayerPosition";
import useDebug from "@/hooks/useDebug";

function LocalPlayerMovementDebugPanel(): ReactNode {
  const localPlayerMovement = useLocalPlayerPosition();

  if (!localPlayerMovement) {
    return null;
  }

  const { position, velocity } = localPlayerMovement;

  return (
    <div className="absolute top-4 right-4 bg-black bg-opacity-50 text-white p-4 rounded">
      <h4 className="text-sm font-bold">Debug Info</h4>
      <p className="text-xs">
        Position:{" "}
        {`(${position[0].toFixed(2)}, ${position[1].toFixed(2)}, ${position[2].toFixed(2)})`}
      </p>
      <p className="text-xs">
        Velocity:{" "}
        {`(${velocity[0].toFixed(2)}, ${velocity[1].toFixed(2)}, ${velocity[2].toFixed(2)})`}
      </p>
      {/*<p className="text-xs">Animation: {localPlayer.currentAnimation}</p>*/}
      {/*<p className="text-xs">
        Moving: {localPlayer.isMoving ? "Yes" : "No"}
      </p>*/}
    </div>
  );
}

export function HeadsUpDisplay(): ReactElement {
  const debug: boolean = useDebug();
  const username: string = useUsername();
  // const { remotePlayers, localPlayer } = usePlayerStore();

  return (
    <>
      <div
        className="absolute top-4 left-4 bg-black bg-opacity-50 text-white p-4 rounded"
        suppressHydrationWarning
      >
        <h3 className="text-lg font-bold">Multiplayer Game</h3>
        <p>Username: {username}</p>
        {/*<p>Players online: {remotePlayers.size + 1}</p>*/}
        <div className="mt-2">
          <p className="text-sm">Controls:</p>
          <p className="text-xs">WASD or Arrow Keys - Move</p>
        </div>
      </div>
      {/* Debug info */}
      {debug && <LocalPlayerMovementDebugPanel />}
    </>
  );
}

export default HeadsUpDisplay;
