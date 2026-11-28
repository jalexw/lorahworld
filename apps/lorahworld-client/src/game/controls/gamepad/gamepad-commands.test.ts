import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { closeMenuDialogs } from "@/stores/menu-dialogs";
import { HOTBAR_SLOT_COUNT } from "@lorahworld/common/Inventory";
import useInventoryStore from "@/stores/useInventoryStore";
import useInventoryOpenStore from "@/stores/useInventoryOpenStore";
import useSkillsOpenStore from "@/stores/useSkillsOpenStore";
import useGameMenuOpenStore from "@/stores/useGameMenuOpenStore";
import useCameraViewModeStore from "@/stores/useCameraViewModeStore";
import useMapEditorStore from "@/stores/useMapEditorStore";
import { cycleIndex, runGamepadCommand } from "./gamepad-commands";

const CONTEXT = { uid: "test-player", connection: null } as const;

// Other suites in the run share these stores: start each test from a clear screen
beforeEach(() => {
  closeMenuDialogs();
  useGameMenuOpenStore.getState().closeMenu();
});

afterEach(() => {
  useInventoryStore.getState().selectSlot(0);
  useInventoryOpenStore.getState().closeInventory();
  useSkillsOpenStore.getState().setOpen(false);
  useGameMenuOpenStore.getState().closeMenu();
});

describe("cycleIndex", () => {
  test("steps round the ring both ways", () => {
    expect(cycleIndex(0, 1, 10)).toBe(1);
    expect(cycleIndex(9, 1, 10)).toBe(0);
    expect(cycleIndex(0, -1, 10)).toBe(9);
    expect(cycleIndex(-1, 1, 3)).toBe(0);
    expect(cycleIndex(0, 1, 0)).toBe(0);
  });
});

describe("runGamepadCommand", () => {
  test("the bumpers step the hotbar's selection round its slots", () => {
    runGamepadCommand({ kind: "cycle_hotbar", direction: -1 }, CONTEXT);
    expect(useInventoryStore.getState().selectedSlotIndex).toBe(HOTBAR_SLOT_COUNT - 1);
    runGamepadCommand({ kind: "cycle_hotbar", direction: 1 }, CONTEXT);
    expect(useInventoryStore.getState().selectedSlotIndex).toBe(0);
  });

  test("a dialog's button opens it one at a time, and the back button closes it", () => {
    runGamepadCommand({ kind: "toggle_dialog", dialog: "inventory" }, CONTEXT);
    expect(useInventoryOpenStore.getState().open).toBeTrue();
    runGamepadCommand({ kind: "toggle_dialog", dialog: "skills" }, CONTEXT);
    expect(useSkillsOpenStore.getState().open).toBeFalse();
    runGamepadCommand({ kind: "close_dialogs" }, CONTEXT);
    expect(useInventoryOpenStore.getState().open).toBeFalse();
  });

  test("the game menu opens, not over a dialog, and closes", () => {
    runGamepadCommand({ kind: "toggle_dialog", dialog: "inventory" }, CONTEXT);
    runGamepadCommand({ kind: "open_game_menu" }, CONTEXT);
    expect(useGameMenuOpenStore.getState().open).toBeFalse();
    runGamepadCommand({ kind: "close_dialogs" }, CONTEXT);
    runGamepadCommand({ kind: "open_game_menu" }, CONTEXT);
    expect(useGameMenuOpenStore.getState().open).toBeTrue();
    runGamepadCommand({ kind: "close_game_menu" }, CONTEXT);
    expect(useGameMenuOpenStore.getState().open).toBeFalse();
  });

  test("swaps the camera view", () => {
    const before = useCameraViewModeStore.getState().mode;
    runGamepadCommand({ kind: "toggle_camera_view" }, CONTEXT);
    expect(useCameraViewModeStore.getState().mode).not.toBe(before);
    runGamepadCommand({ kind: "toggle_camera_view" }, CONTEXT);
    expect(useCameraViewModeStore.getState().mode).toBe(before);
  });

  test("a map editor's tools cycle and its brush resizes", () => {
    useMapEditorStore.getState().selectTool("blocks");
    runGamepadCommand({ kind: "map_editor_cycle_tool", direction: -1 }, CONTEXT);
    expect(useMapEditorStore.getState().tool).toBe("terrain");
    const radius = useMapEditorStore.getState().radius;
    runGamepadCommand({ kind: "map_editor_resize_brush", by: -1 }, CONTEXT);
    expect(useMapEditorStore.getState().radius).toBeLessThanOrEqual(radius);
  });

  test("dropping with no connection does nothing", () => {
    expect(() => runGamepadCommand({ kind: "drop_item" }, CONTEXT)).not.toThrow();
  });
});
