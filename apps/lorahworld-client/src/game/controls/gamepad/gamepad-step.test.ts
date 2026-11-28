import { describe, expect, test } from "bun:test";
import {
  INITIAL_GAMEPAD_STATE,
  gamepadWorldCommands,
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

describe("gamepadWorldCommands", () => {
  test("in the world, each press sends its binding in button order", () => {
    expect(gamepadWorldCommands(["north", "rightBumper"], false)).toEqual([
      { kind: "toggle_dialog", dialog: "inventory" },
      { kind: "cycle_hotbar", direction: 1 },
    ]);
    // The movement buttons send nothing on their own
    expect(gamepadWorldCommands(["south", "east", "leftStick"], false)).toEqual([]);
  });

  test("a map editor's bumpers, west and north are its tools", () => {
    expect(gamepadWorldCommands(["west", "north", "leftBumper"], true)).toEqual([
      { kind: "map_editor_rotate" },
      { kind: "toggle_dialog", dialog: "mapEditor" },
      { kind: "map_editor_cycle_tool", direction: -1 },
    ]);
  });
});

describe("stepGamepad over a menu", () => {
  const inventory = { ...IN_WORLD, openDialog: "inventory" as const };

  test("the D-pad and the left stick move the focus, repeating while held", () => {
    const frames = run(
      [{ held: ["dpadDown"] }, { held: ["dpadDown"] }, {}, { axes: [1, 0, 0, 0] }],
      inventory,
    );
    expect(frames.map((frame) => frame.commands)).toEqual([
      [{ kind: "menu_move", direction: "down" }],
      [],
      [],
      [{ kind: "menu_move", direction: "right" }],
    ]);
    // Held through the repeat delay, it moves again
    let state: IGamepadState = INITIAL_GAMEPAD_STATE;
    const moves: number[] = [];
    for (let frame = 0; frame < 60; frame += 1) {
      const step = stepGamepad(state, fakeSnapshot({ held: ["dpadUp"] }), inventory, FRAME);
      state = step.state;
      moves.push(step.commands.length);
    }
    expect(moves.reduce((sum, count) => sum + count, 0)).toBeGreaterThan(3);
  });

  test("a direction held as the menu opens waits to be pushed again", () => {
    let state: IGamepadState = INITIAL_GAMEPAD_STATE;
    const opening = fakeSnapshot({ held: ["dpadLeft"] });
    state = stepGamepad(state, opening, IN_WORLD, FRAME).state;
    for (let frame = 0; frame < 60; frame += 1) {
      const step = stepGamepad(state, opening, { ...IN_WORLD, openDialog: "crafting" }, FRAME);
      expect(step.commands).toEqual([]);
      state = step.state;
    }
  });

  test("confirm, back, the bumpers and start work the menu", () => {
    expect(run([{ held: ["south"] }], inventory)[0]?.commands).toEqual([{ kind: "menu_activate" }]);
    expect(run([{ held: ["east"] }], inventory)[0]?.commands).toEqual([{ kind: "menu_back" }]);
    expect(run([{ held: ["rightBumper"] }], inventory)[0]?.commands).toEqual([{ kind: "menu_tab", direction: 1 }]);
    expect(run([{ held: ["start"] }], inventory)[0]?.commands).toEqual([{ kind: "close_dialogs" }]);
    expect(run([{ held: ["start"] }], { ...IN_WORLD, gameMenuOpen: true })[0]?.commands).toEqual([
      { kind: "close_game_menu" },
    ]);
  });

  test("the back button over a dialog does not crouch, nor the confirm button jump", () => {
    const [frame] = run([{ held: ["east", "south"] }], inventory);
    expect(frame?.movement.crouch).toBeFalse();
    expect(frame?.movement.jump).toBeFalse();
  });

  test("the right stick scrolls the menu instead of turning the view", () => {
    const [frame] = run([{ axes: [0, 0, 0, 1] }], inventory);
    expect(frame?.look).toBe(NO_GAMEPAD_LOOK);
    expect(frame?.commands).toHaveLength(1);
    expect(frame?.commands[0]?.kind).toBe("menu_scroll");
  });

  test("the chat takes nothing", () => {
    expect(run([{ held: ["start", "south", "dpadUp"] }], { ...IN_WORLD, chatOpen: true })[0]?.commands).toEqual([]);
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
      menu: INITIAL_GAMEPAD_STATE.menu,
    });
    expect(released).toMatchObject({ primary: false, secondary: false, sprint: false, crouch: true });
    expect([...released.held]).toEqual(["north"]);
  });
});
