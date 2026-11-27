"use client";

// gamepad-commands.ts
//
// Carrying out a gamepad press's command through the code the keys and the
// touch menu row run: the hotbar's selection, the held weapon's ability,
// the menu dialogs' one-at-a-time toggles, the throw, the camera view, the
// game menu, the map editor's tools, a conversation's replies and working
// a menu's controls (`menu/menu-focus.ts`). One handler per command kind,
// so an unhandled kind is a type error.

import { HOTBAR_SLOT_COUNT } from "@lorahworld/common/Inventory";
import type GameServerConnection from "@/lib/GameServerConnection";
import useInventoryStore from "@/stores/useInventoryStore";
import useCameraViewModeStore from "@/stores/useCameraViewModeStore";
import useGameMenuOpenStore from "@/stores/useGameMenuOpenStore";
import useMapEditorStore, { MAP_EDITOR_TOOLS } from "@/stores/useMapEditorStore";
import { closeMenuDialogs } from "@/stores/menu-dialogs";
import { openGameMenu, toggleMenuDialog } from "@/game/controls/menu-dialog-toggles";
import { switchHeldAbility } from "@/game/abilities/switch-held-ability";
import { throwHeldItem } from "@/game/items/throw-held-item";
import { chooseHighlightedNpcReply } from "@/game/npcs/npc-reply";
import useNpcDialogStore from "@/stores/useNpcDialogStore";
import { playSoundEffect } from "@/game/audio/GameAudioPlayer";
import type { TGamepadCommand, TGamepadCommandKind } from "./gamepad-bindings";
import {
  activateMenuFocus,
  backOutOfMenu,
  moveMenuFocus,
  scrollMenu,
  switchMenuTab,
} from "./menu/menu-focus";

/** What a command acts with. */
export interface IGamepadCommandContext {
  uid: string;
  connection: GameServerConnection | null;
}

/** `index` stepped by `direction` round a ring of `count`. Pure. */
export function cycleIndex(index: number, direction: 1 | -1, count: number): number {
  if (count <= 0) {
    return 0;
  }
  return (((index + direction) % count) + count) % count;
}

type CommandHandlers = {
  readonly [K in TGamepadCommandKind]: (
    command: Extract<TGamepadCommand, { kind: K }>,
    context: IGamepadCommandContext,
  ) => void;
};

const HANDLERS: CommandHandlers = {
  cycle_hotbar: ({ direction }) => {
    const inventory = useInventoryStore.getState();
    inventory.selectSlot(cycleIndex(inventory.selectedSlotIndex, direction, HOTBAR_SLOT_COUNT));
  },
  switch_ability: () => {
    switchHeldAbility(1);
  },
  toggle_dialog: ({ dialog }) => {
    toggleMenuDialog(dialog);
  },
  drop_item: (_command, { connection, uid }) => {
    if (connection) {
      throwHeldItem(connection, uid);
    }
  },
  toggle_camera_view: () => useCameraViewModeStore.getState().toggleMode(),
  open_game_menu: () => {
    openGameMenu();
  },
  close_game_menu: () => useGameMenuOpenStore.getState().closeMenu(),
  close_dialogs: () => {
    closeMenuDialogs();
  },
  map_editor_rotate: () => {
    useMapEditorStore.getState().rotate(1);
    playSoundEffect("equip_swap");
  },
  map_editor_cycle_tool: ({ direction }) => {
    const editor = useMapEditorStore.getState();
    const index: number = MAP_EDITOR_TOOLS.indexOf(editor.tool);
    const tool = MAP_EDITOR_TOOLS[cycleIndex(index, direction, MAP_EDITOR_TOOLS.length)];
    if (tool) {
      editor.selectTool(tool);
    }
  },
  map_editor_resize_brush: ({ by }) => {
    const editor = useMapEditorStore.getState();
    editor.setRadius(editor.radius + by);
  },
  npc_reply_highlight: ({ direction }) => useNpcDialogStore.getState().moveHighlight(direction),
  npc_reply_choose: (_command, { connection, uid }) => {
    chooseHighlightedNpcReply(connection, uid);
  },
  menu_move: ({ direction }) => moveMenuFocus(direction),
  menu_activate: () => activateMenuFocus(),
  menu_back: () => backOutOfMenu(),
  menu_tab: ({ direction }) => switchMenuTab(direction),
  menu_scroll: ({ pixels }) => scrollMenu(pixels),
};

/** Carry out a press's command. */
export function runGamepadCommand(command: TGamepadCommand, context: IGamepadCommandContext): void {
  const handler = HANDLERS[command.kind] as (
    command: TGamepadCommand,
    context: IGamepadCommandContext,
  ) => void;
  handler(command, context);
}
