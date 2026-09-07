import { beforeEach, describe, expect, test } from "bun:test";
import useWorldAtmosphereStore from "./useWorldAtmosphereStore";

describe("useWorldAtmosphereStore", () => {
  beforeEach(() => {
    useWorldAtmosphereStore.getState().clear();
  });

  test("starts empty and records the first sync", () => {
    expect(useWorldAtmosphereStore.getState().current).toBeNull();
    useWorldAtmosphereStore.getState().syncFromServer({
      world: "lorahworld",
      atmosphere: "overworld",
      weather: "clear",
    });
    expect(useWorldAtmosphereStore.getState().current).toEqual({
      world: "lorahworld",
      atmosphere: "overworld",
      weather: "clear",
    });
  });

  test("an identical sync does not replace the snapshot object", () => {
    const store = useWorldAtmosphereStore.getState();
    store.syncFromServer({ world: "lorahworld", atmosphere: "overworld", weather: "rain" });
    const before = useWorldAtmosphereStore.getState().current;
    store.syncFromServer({ world: "lorahworld", atmosphere: "overworld", weather: "rain" });
    expect(useWorldAtmosphereStore.getState().current).toBe(before);
  });

  test("a weather change, an atmosphere change, or a world swap replaces it", () => {
    const store = useWorldAtmosphereStore.getState();
    store.syncFromServer({ world: "lorahworld", atmosphere: "overworld", weather: "clear" });
    store.syncFromServer({ world: "lorahworld", atmosphere: "overworld", weather: "cloudy" });
    expect(useWorldAtmosphereStore.getState().current?.weather).toBe("cloudy");
    store.syncFromServer({ world: "dungeon", atmosphere: "cavern", weather: "clear" });
    expect(useWorldAtmosphereStore.getState().current).toEqual({
      world: "dungeon",
      atmosphere: "cavern",
      weather: "clear",
    });
  });

  test("clear forgets the world", () => {
    useWorldAtmosphereStore
      .getState()
      .syncFromServer({ world: "lorahworld", atmosphere: "overworld", weather: "clear" });
    useWorldAtmosphereStore.getState().clear();
    expect(useWorldAtmosphereStore.getState().current).toBeNull();
  });
});
