"use client";

import type { ReactElement, ReactNode } from "react";
import useLocalPlayerPosition from "@/game/hooks/useLocalPlayerPosition";
import useDebug from "@/hooks/useDebug";
import useCameraViewKeyBindings from "@/game/controls/useCameraViewKeyBindings";
import useCombatControls from "@/game/controls/useCombatControls";
import useInventoryKeyBindings from "@/game/controls/useInventoryKeyBindings";
import useMapKeyBindings from "@/game/controls/useMapKeyBindings";
import useSkillsKeyBindings from "@/game/controls/useSkillsKeyBindings";
import usePerfOverlayKeyBinding from "@/game/controls/usePerfOverlayKeyBinding";
import usePointerLockStore from "@/stores/usePointerLockStore";
import Hotbar from "./Hotbar";
import PlayerInfoPanel from "./PlayerInfoPanel";
import ChatOverlay from "./ChatOverlay";
import Crosshair from "./Crosshair";
import FarmTargetHint from "./farming/FarmTargetHint";
import ChestTargetHint from "./chest/ChestTargetHint";
import DamageVignette from "./DamageVignette";
import DeathOverlay from "./DeathOverlay";
import InventoryDialog from "./inventory/InventoryDialog";
import ChestDialog from "./chest/ChestDialog";
import Minimap from "./map/Minimap";
import MapDialog from "./map/MapDialog";
import PerfOverlay from "./perf/PerfOverlay";
import BowDrawIndicator from "./archery/BowDrawIndicator";
import SkillsDialog from "./skills/SkillsDialog";
import SkillPointsNudge from "./skills/SkillPointsNudge";
import AbilityBar from "./abilities/AbilityBar";
import DungeonStatusPanel from "./dungeon/DungeonStatusPanel";

function LocalPlayerMovementDebugPanel(): ReactNode {
  const localPlayerMovement = useLocalPlayerPosition();

  if (!localPlayerMovement) {
    return null;
  }

  const { position, velocity } = localPlayerMovement;

  return (
    <div className="bg-black bg-opacity-50 text-white p-4 rounded">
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

/** Tells the player how to engage mouse look until the pointer is locked. */
function MouseLookHint(): ReactNode {
  const locked = usePointerLockStore((state) => state.locked);

  if (locked) {
    return null;
  }

  return (
    <div className="absolute bottom-32 left-1/2 -translate-x-1/2 rounded bg-black/50 px-3 py-1 text-xs text-white/90 pointer-events-none select-none">
      Click to look around · Click again to use your item · Hold to mine a block or draw a bow · R switches a weapon's ability · I opens your inventory · K opens your skills · M opens the map · Q drops the held item · Shift to sprint · Ctrl to crouch · V swaps view · Esc frees the mouse
    </div>
  );
}

export function HeadsUpDisplay(): ReactElement {
  const debug: boolean = useDebug();

  // Swap between first- and third-person views with the V key
  useCameraViewKeyBindings();

  // Left click uses the equipped item: stick swings, fire staff casts
  useCombatControls();

  // I opens the inventory menu, Q throws the held item on the ground
  useInventoryKeyBindings();

  // M opens the full-screen map
  useMapKeyBindings();

  // K opens the skills dialog
  useSkillsKeyBindings();

  // F3 shows frame timing and what caused recent dropped frames
  usePerfOverlayKeyBinding();

  return (
    <>
      {/* Red edge flash when the local player takes damage */}
      <DamageVignette />

      {/* "You died" wash with the respawn countdown, while dead */}
      <DeathOverlay />

      {/* Aiming dot while the pointer is locked */}
      <Crosshair />

      {/* A crop's or bee hive's stage, and its harvest when ready */}
      <FarmTargetHint />

      {/* "Right click to open" under the crosshair on a chest */}
      <ChestTargetHint />

      {/* A bow's draw charge ring and the arrows left, around the crosshair */}
      <BowDrawIndicator />

      {/* Unspent skill points waiting in the skills dialog */}
      <SkillPointsNudge />

      {/* In a dungeon: its name and how much of it is cleared */}
      <DungeonStatusPanel />

      {/* Top-right column: the minimap (wide viewports only) and debug info */}
      <div className="absolute top-3 right-3 flex flex-col items-end gap-2">
        <Minimap />
        {debug && <LocalPlayerMovementDebugPanel />}
      </div>

      {/* Character name, headshot, and health */}
      <PlayerInfoPanel />

      {/* Inventory hotbar */}
      <Hotbar />

      {/* The held weapon's abilities (R switches between them) */}
      <AbilityBar />

      {/* The full inventory (I key): organize slots, character panel */}
      <InventoryDialog />

      {/* An open chest (right click on one): its slots over the inventory */}
      <ChestDialog />

      {/* The full-screen world map (M key) */}
      <MapDialog />

      {/* The skill trees (K key): levels, points, skills to learn */}
      <SkillsDialog />

      {/* Minecraft-style chat (T or Enter to type, / for commands) */}
      <ChatOverlay />

      {/* Mouse-look pointer lock hint */}
      <MouseLookHint />

      {/* Frame timing / hitch attribution (F3) */}
      <PerfOverlay />
    </>
  );
}

export default HeadsUpDisplay;
