"use client";

import type { ReactElement, ReactNode } from "react";
import useLocalPlayerPosition from "@/game/hooks/useLocalPlayerPosition";
import useDebug from "@/hooks/useDebug";
import useCameraViewKeyBindings from "@/game/controls/useCameraViewKeyBindings";
import Hotbar from "./Hotbar";
import PlayerInfoPanel from "./PlayerInfoPanel";

function LocalPlayerMovementDebugPanel(): ReactNode {
  const localPlayerMovement = useLocalPlayerPosition();

  if (!localPlayerMovement) {
    return null;
  }

  const { position, velocity } = localPlayerMovement;

  return (
    <div className="absolute top-4 right-4 bg-black bg-opacity-50 text-white p-4 rounded">
      <h4 className="text-sm font-bold">Debug Info</h4>
      {position && (
        <p className="text-xs">
          Position:{" "}
          {`(${position[0].toFixed(2)}, ${position[1].toFixed(2)}, ${position[2].toFixed(2)})`}
        </p>
      )}
      {velocity && (
        <p className="text-xs">
          Velocity:{" "}
          {`(${velocity[0].toFixed(2)}, ${velocity[1].toFixed(2)}, ${velocity[2].toFixed(2)})`}
        </p>
      )}
    </div>
  );
}

export function HeadsUpDisplay(): ReactElement {
  const debug: boolean = useDebug();

  // Swap between first- and third-person views with the V key
  useCameraViewKeyBindings();

  return (
    <>
      {/* Debug info */}
      {debug && <LocalPlayerMovementDebugPanel />}

      {/* Character name, headshot, and health */}
      <PlayerInfoPanel />

      {/* Inventory hotbar */}
      <Hotbar />
    </>
  );
}

export default HeadsUpDisplay;
