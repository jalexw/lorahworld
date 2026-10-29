"use client";

// map-editor-controls.ts
//
// What the two hands do while the local player's game mode edits the map
// (see `@lorahworld/common/MapEditor`), in place of the weapon, mining and
// placing the hotbar's item would do (`useCombatControls` hands the presses
// over). By the tool in hand (useMapEditorStore):
//
//   - blocks: the "use" hand places the palette's block in the aimed cell,
//     the "attack" hand breaks the aimed block outright;
//   - prefabs: the "use" hand sets the selected prefab down, turned and
//     seeded as the panel says; the "attack" hand still breaks blocks;
//   - terrain: the "attack" hand strokes the terrain brush round the aimed
//     ground — flattening to the height first pressed on.
//
// Holding the attack hand repeats it (another block broken, another brush
// stroke) every `MAP_EDITOR_REPEAT_MS` for as long as it is held and the
// aim stays engaged with no menu open; the server stays the judge of every
// edit.

import type GameServerConnection from "@/lib/GameServerConnection";
import useMapEditorStore from "@/stores/useMapEditorStore";
import useGameMenuOpenStore from "@/stores/useGameMenuOpenStore";
import { isMenuDialogOpen } from "@/stores/menu-dialogs";
import { isAimEngaged } from "@/game/controls/aim-engaged";
import { readPlayerGameMode } from "@/game/hooks/usePlayerGameMode";
import terrainOnlySampler from "@/game/world/terrain/terrain-only-sampler";
import type { TNotify } from "@/game/world/blocks/portal-placement";
import { aimMapEditor, brushCenterOf } from "./map-editor-aim";
import { breakAimedBlock, placePaletteBlock, type IMapEditorEditOpts } from "./map-editor-block-edits";
import { createTerrainBrushStroker, setPrefabDown } from "./map-editor-requests";

/** How often a held attack hand repeats: another block broken, another brush stroke. */
export const MAP_EDITOR_REPEAT_MS = 180 as const satisfies number;

/** How long between two placements or prefabs, so an autorepeating click storm does not flood the server. */
export const MAP_EDITOR_USE_COOLDOWN_MS = 150 as const satisfies number;

export interface IMapEditorControlsOpts {
  uid: string;
  getConnection: () => GameServerConnection | null;
  notify: TNotify;
  /** Played on every edit made: the arm's swing. */
  onEdit: () => void;
}

export interface IMapEditorControls {
  press: (button: 0 | 2) => void;
  release: () => void;
  dispose: () => void;
}

export function createMapEditorControls(opts: IMapEditorControlsOpts): IMapEditorControls {
  let repeat: ReturnType<typeof setInterval> | null = null;
  let useReadyAtMs = 0;
  let stroker: ReturnType<typeof createTerrainBrushStroker> | null = null;
  let strokerConnection: GameServerConnection | null = null;

  function editOpts(): IMapEditorEditOpts | null {
    const connection = opts.getConnection();
    return connection ? { uid: opts.uid, connection, notify: opts.notify } : null;
  }

  function brushStroker(edit: IMapEditorEditOpts) {
    if (!stroker || strokerConnection !== edit.connection) {
      stroker = createTerrainBrushStroker(edit);
      strokerConnection = edit.connection;
    }
    return stroker;
  }

  /** Whether the hands may still act: aim engaged, nothing over the game, still editing the map. */
  function mayAct(): boolean {
    return (
      isAimEngaged() &&
      !useGameMenuOpenStore.getState().open &&
      !isMenuDialogOpen() &&
      readPlayerGameMode(opts.uid).edits_map
    );
  }

  function stopRepeat(): void {
    if (repeat !== null) {
      clearInterval(repeat);
      repeat = null;
    }
  }

  /** The attack hand, once: break a block, or stroke the brush. */
  function attack(level: number | undefined): void {
    const edit = editOpts();
    if (!edit) {
      return;
    }
    const { tool, brush, radius } = useMapEditorStore.getState();
    const acted: boolean =
      tool === "terrain" ? brushStroker(edit).stroke(brush, radius, level) : breakAimedBlock(edit);
    if (acted) {
      opts.onEdit();
    }
  }

  function use(): void {
    const edit = editOpts();
    const now: number = performance.now();
    if (!edit || now < useReadyAtMs) {
      return;
    }
    const { tool, block_type } = useMapEditorStore.getState();
    const acted: boolean =
      tool === "blocks" ? placePaletteBlock(edit, block_type) : tool === "prefabs" ? setPrefabDown(edit) : false;
    if (acted) {
      useReadyAtMs = now + MAP_EDITOR_USE_COOLDOWN_MS;
      opts.onEdit();
    }
  }

  return {
    press: (button): void => {
      if (!mayAct()) {
        return;
      }
      if (button === 2) {
        use();
        return;
      }
      stopRepeat();
      // Flattening holds the height first pressed on for the whole hold
      const center = brushCenterOf(aimMapEditor(opts.uid));
      const ground: number | null =
        useMapEditorStore.getState().brush === "flatten" && center
          ? terrainOnlySampler()(center[0], center[1])
          : null;
      const level: number | undefined = ground !== null && Number.isFinite(ground) ? ground : undefined;
      attack(level);
      repeat = setInterval((): void => {
        if (!mayAct()) {
          stopRepeat();
          return;
        }
        attack(level);
      }, MAP_EDITOR_REPEAT_MS);
    },
    release: stopRepeat,
    dispose: stopRepeat,
  };
}

export default createMapEditorControls;
