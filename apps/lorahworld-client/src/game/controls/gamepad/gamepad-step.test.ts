import { describe, expect, test } from "bun:test";
import {
  INITIAL_GAMEPAD_STATE,
  gamepadCommandsForPresses,
  releasedGamepadState,
  stepGamepad,
  type IGamepadContext,
  type IGamepadFrame,
  type IGamepadState,
} from "./gamepad-step";
import { fakeSnapshot, type IFakeGamepadInput } from "./fake-gamepad";
import { NO_GAMEPAD_LOOK } from "./gamepad-sticks";

const IN_WORLD: IGamepadContext = {
  gameMenuOpen: false,
  openDialog: null,
  chatOpen: false,
  editsMap: false,
  dead: false,
};

const FRAME = 1 / 60;

/** Step through the inputs one frame each, from the initial state. */
function run(inputs: readonly IFakeGamepadInput[], context: IGamepadContext = IN_WORLD): IGamepadFrame[] {
  let state: IGamepadState = INITIAL_GAMEPAD_STATE;
  return inputs.map((input) => {
    const frame = stepGamepad(state, fakeSnapshot(input), context, FRAME);
    state = frame.state;
    return frame;
  });
}

describe("stepGamepad: movement", () => {
  test("a resting pad holds nothing", () => {
    const [frame] = run([{}]);
    expect(frame?.movement).toEqual({ stick: null, jump: false, crouch: false, sprint: false });
    expect(frame?.commands).toEqual([]);
    expect(frame?.look).toBe(NO_GAMEPAD_LOOK);
  });

  test("the left stick walks, the south button jumps while held", () => {
    const [frame] = run([{ axes: [0, -1, 0, 0], held: ["south"] }]);
    expect(frame?.movement.stick).toEqual({ x: 0, y: 1 });
    expect(frame?.movement.jump).toBeTrue();
  });

  test("the east button toggles the crouch on its press", () => {
    const frames = run([{ held: ["east"] }, { held: ["east"] }, {}, { held: ["east"] }]);
    expect(frames.map((frame) => frame.movement.crouch)).toEqual([true, true, true, false]);
  });

  test("clicking the stick sprints until it stops pushing forward", () => {
    const forward = { axes: [0, -1, 0, 0] } as const satisfies IFakeGamepadInput;
    const frames = run([
      forward,
      { ...forward, held: ["leftStick"] },
      forward,
      { axes: [0, 1, 0, 0] }, // pulled back: the sprint ends
      forward,
    ]);
    expect(frames.map((frame) => frame.movement.sprint)).toEqual([false, true, true, false, false]);
  });

  test("clicking the stick again stops the sprint; clicking at rest starts none", () => {
    const forward = { axes: [0, -1, 0, 0] } as const satisfies IFakeGamepadInput;
    const frames = run([{ ...forward, held: ["leftStick"] }, forward, { ...forward, held: ["leftStick"] }]);
    expect(frames.map((frame) => frame.movement.sprint)).toEqual([true, true, false]);
    expect(run([{ held: ["leftStick"] }, { axes: [0, -1, 0, 0] }])[1]?.movement.sprint).toBeFalse();
  });
});

describe("stepGamepad: looking", () => {
  test("the right stick turns the view in the world", () => {
    const [frame] = run([{ axes: [0, 0, 1, 0] }]);
    expect(frame?.look.yaw).toBeGreaterThan(0);
  });

  test("the view holds still over a menu, a dialog, the chat, and while dead", () => {
    const look = { axes: [0, 0, 1, -1] } as const satisfies IFakeGamepadInput;
    for (const context of [
      { ...IN_WORLD, gameMenuOpen: true },
      { ...IN_WORLD, openDialog: "inventory" as const },
      { ...IN_WORLD, chatOpen: true },
      { ...IN_WORLD, dead: true },
    ]) {
      expect(run([look], context)[0]?.look).toBe(NO_GAMEPAD_LOOK);
    }
  });
});

describe("stepGamepad: the hands", () => {
  test("the right trigger presses the attack hand and lets it go", () => {
    const frames = run([{ rightTrigger: 0.9 }, { rightTrigger: 0.6 }, { rightTrigger: 0.1 }]);
    expect(frames.map((frame) => frame.primary)).toEqual(["press", null, "release"]);
  });

  test("the left trigger presses the use hand once per pull", () => {
    const frames = run([{ leftTrigger: 1 }, { leftTrigger: 1 }, {}, { leftTrigger: 1 }]);
    expect(frames.map((frame) => frame.secondary)).toEqual(["press", null, null, "press"]);
  });

  test("a dialog opening under a held trigger lets the hand go", () => {
    let state: IGamepadState = INITIAL_GAMEPAD_STATE;
    const held = fakeSnapshot({ rightTrigger: 1 });
    state = stepGamepad(state, held, IN_WORLD, FRAME).state;
    const frame = stepGamepad(state, held, { ...IN_WORLD, openDialog: "chest" }, FRAME);
    expect(frame.primary).toBe("release");
    expect(frame.movement.stick).toBeNull();
  });
});

describe("gamepadCommandsForPresses", () => {
  test("in the world, each press sends its binding in button order", () => {
    expect(gamepadCommandsForPresses(["north", "rightBumper"], IN_WORLD)).toEqual([
      { kind: "toggle_dialog", dialog: "inventory" },
      { kind: "cycle_hotbar", direction: 1 },
    ]);
    // The movement buttons send nothing on their own
    expect(gamepadCommandsForPresses(["south", "east", "leftStick"], IN_WORLD)).toEqual([]);
  });

  test("a map editor's bumpers, west and north are its tools", () => {
    const editing = { ...IN_WORLD, editsMap: true };
    expect(gamepadCommandsForPresses(["west", "north", "leftBumper"], editing)).toEqual([
      { kind: "map_editor_rotate" },
      { kind: "toggle_dialog", dialog: "mapEditor" },
      { kind: "map_editor_cycle_tool", direction: -1 },
    ]);
  });

  test("over a dialog only its own button or a back button counts", () => {
    const inventory = { ...IN_WORLD, openDialog: "inventory" as const };
    expect(gamepadCommandsForPresses(["north"], inventory)).toEqual([
      { kind: "toggle_dialog", dialog: "inventory" },
    ]);
    expect(gamepadCommandsForPresses(["dpadRight", "rightBumper"], inventory)).toEqual([]);
    expect(gamepadCommandsForPresses(["east"], inventory)).toEqual([{ kind: "close_dialogs" }]);
    expect(gamepadCommandsForPresses(["start"], { ...IN_WORLD, openDialog: "npcDialog" })).toEqual([
      { kind: "close_dialogs" },
    ]);
  });

  test("over a conversation the D-pad moves between replies and the confirm button answers", () => {
    const talking = { ...IN_WORLD, openDialog: "npcDialog" as const };
    expect(gamepadCommandsForPresses(["south", "dpadUp", "dpadDown"], talking)).toEqual([
      { kind: "npc_reply_choose" },
      { kind: "npc_reply_highlight", direction: -1 },
      { kind: "npc_reply_highlight", direction: 1 },
    ]);
    // Not a jump, and the world's D-pad bindings wait
    expect(run([{ held: ["south"] }], talking)[0]?.movement.jump).toBeFalse();
    expect(gamepadCommandsForPresses(["dpadLeft"], talking)).toEqual([]);
  });

  test("the game menu closes on a back button, and the chat takes nothing", () => {
    const menu = { ...IN_WORLD, gameMenuOpen: true };
    expect(gamepadCommandsForPresses(["start"], menu)).toEqual([{ kind: "close_game_menu" }]);
    expect(gamepadCommandsForPresses(["north"], menu)).toEqual([]);
    expect(gamepadCommandsForPresses(["start", "north"], { ...IN_WORLD, chatOpen: true })).toEqual([]);
  });

  test("the back button over a dialog does not crouch", () => {
    const frames = run([{ held: ["east"] }], { ...IN_WORLD, openDialog: "map" });
    expect(frames[0]?.movement.crouch).toBeFalse();
    expect(frames[0]?.commands).toEqual([{ kind: "close_dialogs" }]);
  });
});

describe("releasedGamepadState", () => {
  test("puts the hands up and ends the sprint, keeping the crouch and the held buttons", () => {
    const released = releasedGamepadState({
      held: new Set(["north"]),
      primary: true,
      secondary: true,
      crouch: true,
      sprint: true,
    });
    expect(released).toMatchObject({ primary: false, secondary: false, sprint: false, crouch: true });
    expect([...released.held]).toEqual(["north"]);
  });
});
