"use client";

import type { ReactElement, ReactNode } from "react";
import { cn } from "@schemavaults/ui";
import useLocalPlayerPosition from "@/game/hooks/useLocalPlayerPosition";
import useDebug from "@/hooks/useDebug";
import useCameraViewKeyBindings from "@/game/controls/useCameraViewKeyBindings";
import useCombatControls from "@/game/controls/useCombatControls";
import useInventoryKeyBindings from "@/game/controls/useInventoryKeyBindings";
import useMapKeyBindings from "@/game/controls/useMapKeyBindings";
import useSkillsKeyBindings from "@/game/controls/useSkillsKeyBindings";
import useCraftingKeyBindings from "@/game/controls/useCraftingKeyBindings";
import usePerfOverlayKeyBinding from "@/game/controls/usePerfOverlayKeyBinding";
import useMapEditorKeyBindings from "@/game/controls/useMapEditorKeyBindings";
import usePlayerListKeyBindings from "@/game/controls/usePlayerListKeyBindings";
import useEmoteMenuKeyBindings from "@/game/controls/useEmoteMenuKeyBindings";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import usePlayerGameMode from "@/game/hooks/usePlayerGameMode";
import useCloseMapEditorWhenLeft from "@/game/map-editor/useCloseMapEditorWhenLeft";
import usePointerLockStore from "@/stores/usePointerLockStore";
import useTouchControlsStore from "@/stores/useTouchControlsStore";
import useSyncTouchControlsEnabled from "@/game/controls/useSyncTouchControlsEnabled";
import type { IGameActions } from "@/game/controls/game-actions";
import { useRegisterGamepadGameActions } from "@/game/controls/gamepad/gamepad-game-actions";
import useGamepadFocusRing from "@/game/controls/gamepad/menu/useGamepadFocusRing";
import useGamepadStore from "@/stores/useGamepadStore";
import Hotbar from "./Hotbar";
import PlayerInfoPanel from "./PlayerInfoPanel";
import ChatOverlay from "./ChatOverlay";
import Crosshair from "./Crosshair";
import FarmTargetHint from "./farming/FarmTargetHint";
import ChestTargetHint from "./chest/ChestTargetHint";
import FishingHint from "./fishing/FishingHint";
import DamageVignette from "./DamageVignette";
import UnderwaterOverlay from "./UnderwaterOverlay";
import DeathOverlay from "./DeathOverlay";
import InventoryDialog from "./inventory/InventoryDialog";
import ChestDialog from "./chest/ChestDialog";
import Minimap from "./map/Minimap";
import MapDialog from "./map/MapDialog";
import PerfOverlay from "./perf/PerfOverlay";
import BowDrawIndicator from "./archery/BowDrawIndicator";
import SkillsDialog from "./skills/SkillsDialog";
import CraftingDialog from "./crafting/CraftingDialog";
import SkillPointsNudge from "./skills/SkillPointsNudge";
import AbilityBar from "./abilities/AbilityBar";
import DungeonStatusPanel from "./dungeon/DungeonStatusPanel";
import TutorialPanel from "./tutorial/TutorialPanel";
import QuestTracker from "./quests/QuestTracker";
import GameModeBadge from "./GameModeBadge";
import MapEditorDialog from "./map-editor/MapEditorDialog";
import MapEditorToolbar from "./map-editor/MapEditorToolbar";
import { FullscreenPrompt, TouchControls } from "./touch";
import ArrivalIris from "./ArrivalIris";
import ArrivalHudReveal from "./ArrivalHudReveal";
import NpcDialogPanel from "./npcs/NpcDialogPanel";
import PlayerListOverlay from "./players/PlayerListOverlay";
import PlayersDialog from "./players/PlayersDialog";
import PartyFrames from "./party/PartyFrames";
import EmoteMenuDialog from "./emotes/EmoteMenuDialog";
import GamepadControlsHint from "./GamepadControlsHint";
import GamepadMenuHint from "./GamepadMenuHint";
import useNpcDialogStore from "@/stores/useNpcDialogStore";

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

/**
 * Tells the player how to engage mouse look until the pointer is locked.
 * Not with the touch controls on, nor while a gamepad plays: they have
 * their own hints (hud/touch/, GamepadControlsHint).
 */
function MouseLookHint(): ReactNode {
  const locked = usePointerLockStore((state) => state.locked);
  const touch = useTouchControlsStore((state) => state.enabled);
  const gamepad: boolean = useGamepadStore((state) => state.active);
  // A conversation has the mouse; its panel says what to press
  const talking: boolean = useNpcDialogStore((state) => state.open);

  if (locked || touch || gamepad || talking) {
    return null;
  }

  return (
    <div className="absolute bottom-32 left-1/2 -translate-x-1/2 rounded bg-black/50 px-3 py-1 text-xs text-white/90 pointer-events-none select-none">
      Click to look around · Click again to use your item · Right click someone to talk · Hold to mine a block or draw a bow · R switches a weapon's ability · I opens your inventory · K opens your skills · B opens crafting · M opens the map · G emotes · Hold Tab for who's online · O for players &amp; your party · Q drops the held item · Shift to sprint · Ctrl to crouch · V swaps view · Esc frees the mouse
    </div>
  );
}

export function HeadsUpDisplay(): ReactElement {
  const debug: boolean = useDebug();

  // The touch controls (the stick, the action buttons, drag-to-look) on a
  // touch screen, or wherever the game menu's setting asks for them
  const touch: boolean = useSyncTouchControlsEnabled();

  // Swap between first- and third-person views with the V key
  useCameraViewKeyBindings();

  // Left click uses the equipped item: stick swings, fire staff casts — and
  // the same two hands as actions for the touch controls' buttons and a
  // gamepad's triggers
  const actions: IGameActions = useCombatControls();
  useRegisterGamepadGameActions(actions);

  // A gamepad works the menus by focus (game/controls/gamepad/menu/): ring
  // the control it rests on
  useGamepadFocusRing("game");

  // I opens the inventory menu, Q throws the held item on the ground
  useInventoryKeyBindings();

  // M opens the full-screen map
  useMapKeyBindings();

  // K opens the skills dialog
  useSkillsKeyBindings();

  // B opens the crafting dialog
  useCraftingKeyBindings();

  // F3 shows frame timing and what caused recent dropped frames
  usePerfOverlayKeyBinding();

  // Holding Tab shows who is online, O opens the Players dialog (and the
  // party); G opens the emote menu
  usePlayerListKeyBindings();
  useEmoteMenuKeyBindings();

  // A map editor's keys: P opens the palette, 1-3 pick the tool, R turns
  // the prefab, [ and ] size the brush — and the panel shut once the mode
  // is left
  const uid: string = useActiveUserUid();
  const editsMap: boolean = usePlayerGameMode(uid).edits_map;
  useMapEditorKeyBindings(uid);
  useCloseMapEditorWhenLeft(editsMap);

  return (
    <>
      {/* Arriving in the world: the iris opening over the view */}
      <ArrivalIris />

      {/* ... and the HUD held back until the camera has come down */}
      <ArrivalHudReveal>
        {/* The blue-green murk while the camera is under water */}
        <UnderwaterOverlay />

        {/* Red edge flash when the local player takes damage */}
        <DamageVignette />

        {/* "You died" wash with the respawn countdown, while dead */}
        <DeathOverlay />

        {/* Aiming dot while the pointer is locked */}
        <Crosshair />

        {/* A crop's or bee hive's stage, and its harvest when ready */}
        <FarmTargetHint />

        {/* "Right click to open" under the crosshair on a chest (or to
            craft, on a crafting station) */}
        <ChestTargetHint />
        <FishingHint />

        {/* A bow's draw charge ring and the arrows left, around the crosshair */}
        <BowDrawIndicator />

        {/* Unspent skill points waiting in the skills dialog */}
        <SkillPointsNudge />

        {/* In a dungeon: its name and how much of it is cleared */}
        <DungeonStatusPanel />

        {/* In the tutorial: the step the player is on and what to do */}
        <TutorialPanel />

        {/* Outside survival (a spectator): the mode, and how to fly */}
        <GameModeBadge />

        {/* Top-right column: the minimap (wide viewports only), the quests
            taken on and debug info — under the touch controls' menu row
            when that is there */}
        <div
          className={cn(
            "absolute right-3 flex flex-col items-end gap-2",
            touch ? "top-14" : "top-3",
          )}
        >
          <Minimap />
          <QuestTracker />
          {/* With the touch controls, the party under the quests (the
              player's own card has the top-left corner) */}
          {touch && <PartyFrames placement="column" />}
          {debug && <LocalPlayerMovementDebugPanel />}
        </div>

        {/* The party's members and the invitations waiting, top left */}
        {!touch && <PartyFrames placement="corner" />}

        {/* Character name, headshot, and health */}
        <PlayerInfoPanel />

        {/* Inventory hotbar — or, editing the map, the map editor's tools */}
        {editsMap ? <MapEditorToolbar /> : <Hotbar />}

        {/* The held weapon's abilities (R switches between them) */}
        {!editsMap && <AbilityBar />}

        {/* The map editor's palette, prefabs and terrain brushes (P key) */}
        {editsMap && <MapEditorDialog />}

        {/* The full inventory (I key): organize slots, character panel */}
        <InventoryDialog />

        {/* An open chest (right click on one): its slots over the inventory */}
        <ChestDialog />

        {/* The full-screen world map (M key) */}
        <MapDialog />

        {/* The skill trees (K key): levels, points, skills to learn */}
        <SkillsDialog />

        {/* Crafting and brewing (B key, or a right click on a station) */}
        <CraftingDialog />

        {/* The emote wheel (G key): act something out for everyone in sight */}
        <EmoteMenuDialog />

        {/* Who is online: a glance while Tab is held, and the touch menu's
            dialog with a whisper on every row */}
        <PlayerListOverlay />
        <PlayersDialog />

        {/* Minecraft-style chat (T or Enter to type, / for commands) */}
        <ChatOverlay />

        {/* Mouse-look pointer lock hint — or, playing with a gamepad, its legend */}
        <MouseLookHint />
        <GamepadControlsHint />

        {/* Over a menu, playing with a gamepad: how the pad works it */}
        <GamepadMenuHint />

        {/* The stick, the action buttons and the menu row, on touch screens */}
        <TouchControls actions={actions} />

        {/* A conversation with an NPC (right click / Use on one), over the touch controls */}
        <NpcDialogPanel />

        {/* On a phone-sized screen: the offer to play fullscreen */}
        <FullscreenPrompt />

        {/* Frame timing / hitch attribution (F3) */}
        <PerfOverlay />
      </ArrivalHudReveal>
    </>
  );
}

export default HeadsUpDisplay;
