import { describe, expect, test } from "bun:test";
import { readWorldSettingRequest } from "./world-setting-request";
import { readAdminPlayerCommandRequest } from "./admin-player-command-request";

describe("readWorldSettingRequest", () => {
  const read = readWorldSettingRequest("weather");

  test("names the value and the world", () => {
    expect(read(["rain", "lorahworld"])).toEqual({
      weather: "rain",
      world: "lorahworld",
    });
  });

  test("leaves out a missing, undefined or null world (every world)", () => {
    expect(read(["rain"])).toEqual({ weather: "rain" });
    expect(read(["rain", undefined])).toEqual({ weather: "rain" });
    expect(read(["rain", null])).toEqual({ weather: "rain" });
  });

  test("passes junk worlds on for the schema to reject", () => {
    expect(read(["rain", 5])).toEqual({ weather: "rain", world: 5 });
  });
});

describe("readAdminPlayerCommandRequest", () => {
  test("a missing request reads as an empty one (the requester)", () => {
    expect(readAdminPlayerCommandRequest([])).toEqual({});
  });

  test("drops a null or undefined target", () => {
    expect(readAdminPlayerCommandRequest([{ target: null }])).toEqual({});
    expect(
      readAdminPlayerCommandRequest([
        { item_type_id: "dirt_block", target: undefined },
      ]),
    ).toEqual({ item_type_id: "dirt_block" });
  });

  test("keeps a named target and passes non-objects on untouched", () => {
    expect(readAdminPlayerCommandRequest([{ target: "Alice" }])).toEqual({
      target: "Alice",
    });
    expect(readAdminPlayerCommandRequest(["Alice"])).toBe("Alice");
  });
});
