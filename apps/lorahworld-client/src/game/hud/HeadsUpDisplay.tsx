import useUsername from "@/hooks/useUsername";
import { usePlayerStore } from "@/stores/usePlayerStore";
import { ReactElement } from "react";

export function HeadsUpDisplay(): ReactElement {
  const username = useUsername();
  const { remotePlayers, localPlayer } = usePlayerStore();

  return (
    <>
      <div className="absolute top-4 left-4 bg-black bg-opacity-50 text-white p-4 rounded">
        <h3 className="text-lg font-bold">Multiplayer Game</h3>
        <p>Username: {username}</p>
        <p>Players online: {remotePlayers.size + (localPlayer ? 1 : 0)}</p>
        <div className="mt-2">
          <p className="text-sm">Controls:</p>
          <p className="text-xs">WASD or Arrow Keys - Move</p>
          <p className="text-xs">Mouse + Drag - Look around</p>
        </div>
      </div>
      {/* Debug info */}
      {localPlayer && (
        <div className="absolute top-4 right-4 bg-black bg-opacity-50 text-white p-4 rounded">
          <h4 className="text-sm font-bold">Debug Info</h4>
          <p className="text-xs">
            Position: ({localPlayer.position[0].toFixed(2)}, {localPlayer.position[1].toFixed(2)}, {localPlayer.position[2].toFixed(2)})
          </p>
          <p className="text-xs">Animation: {localPlayer.currentAnimation}</p>
          <p className="text-xs">Moving: {localPlayer.isMoving ? "Yes" : "No"}</p>
        </div>
      )}
    </>
  )
}

export default HeadsUpDisplay;
