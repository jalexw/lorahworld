import { describe, expect, test } from "bun:test";
import { SOCKET_EVENT_HANDLERS } from "./registry";

describe("socket event names", () => {
  // The game server also runs in the client's Web Worker for offline play,
  // built by Next: in dev, React Fast Refresh takes any call to a
  // `use<Capital>…` function for a hook and wraps the function making it —
  // and the wrapped world-input handler (`worlds.useBed(...)`) lost its
  // `forward`, so the input never reached the world. Name events (and so
  // the WorldManager methods and game loop listeners named after them)
  // anything else.
  test("no event is named like a React hook", () => {
    for (const event of Object.keys(SOCKET_EVENT_HANDLERS)) {
      expect(event).not.toMatch(/^use[A-Z0-9]/);
    }
  });
});
