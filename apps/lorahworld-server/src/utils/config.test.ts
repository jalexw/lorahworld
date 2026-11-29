import { resolveDefaultBuilding, resolveDefaultDungeonPortals, resolveDefaultPvp, resolveDefaultInventoryOnDeath, resolveTutorialSetting } from "./config";
import { describe, expect, test } from "bun:test";
import {
  parseAdminUids,
  parseGameServerPassword,
  parseInsecureUidAuthFlag,
  resolveDefaultMobDespawning,
  resolveDefaultAtmosphere,
  resolveDefaultMobSpawning,
  resolveDefaultMovementFriction,
  resolveDefaultTerrainGeneratorId,
  toPublicServerConfig,
  type LorahworldServerRuntimeConfig,
} from "./config";
import {
  BRIDGE_TEST_WORLD_GENERATOR_ID,
  BRIDGE_TEST_WORLD_ID,
  FLAT_TEST_WORLD_GENERATOR_ID,
  FLAT_TEST_WORLD_ID,
  resolveTestWorld,
} from "@lorahworld/common/TestWorlds";
import {
  DEFAULT_AIR_FRICTION,
  DEFAULT_GROUND_FRICTION,
} from "@lorahworld/common/physics";
import {
  DefaultChunkRenderDistance,
  DefaultClientMaxRenderDistance,
  DefaultChunkSize,
  IN_GAME_DAY_TICKS,
} from "@lorahworld/common/LorahworldServerConfig";
import { DEFAULT_TERRAIN_GENERATOR_ID } from "@lorahworld/common/ChunkTerrainGenerator";

describe("parseInsecureUidAuthFlag", () => {
  test.each([undefined, "", "false", "TRUE", "1", "yes", "garbage"])(
    "returns false when the flag is %p",
    (raw_flag_value) => {
      expect(
        parseInsecureUidAuthFlag({
          environment: "development",
          raw_flag_value,
          node_env: "development",
        }),
      ).toBe(false);
    },
  );

  test("returns true in the development environment", () => {
    expect(
      parseInsecureUidAuthFlag({
        environment: "development",
        raw_flag_value: "true",
        node_env: "development",
      }),
    ).toBe(true);
  });

  test("tolerates surrounding whitespace in the flag value", () => {
    expect(
      parseInsecureUidAuthFlag({
        environment: "development",
        raw_flag_value: " true ",
        node_env: "test",
      }),
    ).toBe(true);
  });

  test("returns true in the test environment", () => {
    expect(
      parseInsecureUidAuthFlag({
        environment: "test",
        raw_flag_value: "true",
        node_env: "test",
      }),
    ).toBe(true);
  });

  test("the test environment is authoritative even with NODE_ENV=production (compiled test deployments)", () => {
    expect(
      parseInsecureUidAuthFlag({
        environment: "test",
        raw_flag_value: "true",
        node_env: "production",
      }),
    ).toBe(true);
  });

  test.each(["staging", "production"] as const)(
    "throws in the '%s' environment",
    (environment) => {
      expect(() =>
        parseInsecureUidAuthFlag({
          environment,
          raw_flag_value: "true",
          node_env: "development",
        }),
      ).toThrow(/Refusing to boot/);
    },
  );

  test("throws when NODE_ENV is production in the development environment", () => {
    expect(() =>
      parseInsecureUidAuthFlag({
        environment: "development",
        raw_flag_value: "true",
        node_env: "production",
      }),
    ).toThrow(/NODE_ENV=production/);
  });
});

describe("parseGameServerPassword", () => {
  test.each([undefined, "", "   ", "\t\n"])(
    "returns null (no password required) when the variable is %p",
    (raw_value) => {
      expect(parseGameServerPassword(raw_value)).toBeNull();
    },
  );

  test("returns the configured password", () => {
    expect(parseGameServerPassword("correct-horse-battery-staple")).toBe(
      "correct-horse-battery-staple",
    );
  });

  test("trims surrounding whitespace picked up from .env / compose", () => {
    expect(parseGameServerPassword("  hunter2\n")).toBe("hunter2");
  });

  test("keeps whitespace inside the password", () => {
    expect(parseGameServerPassword("two words")).toBe("two words");
  });
});

describe("parseAdminUids", () => {
  test.each([undefined, "", "   ", ",", " , "])(
    "grants nobody when the variable is %p",
    (raw_value) => {
      expect(parseAdminUids(raw_value)).toEqual([]);
    },
  );

  test("parses a comma separated list", () => {
    expect(parseAdminUids("uid-a,uid-b")).toEqual(["uid-a", "uid-b"]);
  });

  test("tolerates whitespace as a separator and around entries", () => {
    expect(parseAdminUids("  uid-a ,\n uid-b uid-c  ")).toEqual([
      "uid-a",
      "uid-b",
      "uid-c",
    ]);
  });

  test("de-duplicates repeated uids", () => {
    expect(parseAdminUids("uid-a,uid-a,uid-b")).toEqual(["uid-a", "uid-b"]);
  });
});

describe("resolveDefaultTerrainGeneratorId", () => {
  test.each([undefined, "", "   "])(
    "falls back to the global default for ordinary worlds when the variable is %p",
    (raw_value) => {
      expect(
        resolveDefaultTerrainGeneratorId({
          raw_value,
          default_world_id: "lorahworld",
        }),
      ).toBe(DEFAULT_TERRAIN_GENERATOR_ID);
    },
  );

  test.each([
    [BRIDGE_TEST_WORLD_ID, BRIDGE_TEST_WORLD_GENERATOR_ID],
    [FLAT_TEST_WORLD_ID, FLAT_TEST_WORLD_GENERATOR_ID],
  ])(
    "a default world id naming test world '%s' implies its fixture generator",
    (world_id, generator_id) => {
      expect(
        resolveDefaultTerrainGeneratorId({
          raw_value: undefined,
          default_world_id: world_id,
        }),
      ).toBe(generator_id);
    },
  );

  test("an explicitly configured generator wins over the test world's fixture", () => {
    expect(
      resolveDefaultTerrainGeneratorId({
        raw_value: "flat_v1",
        default_world_id: BRIDGE_TEST_WORLD_ID,
      }),
    ).toBe("flat_v1");
  });

  test("test world fixture generator ids are accepted when configured explicitly", () => {
    expect(
      resolveDefaultTerrainGeneratorId({
        raw_value: BRIDGE_TEST_WORLD_GENERATOR_ID,
        default_world_id: "lorahworld",
      }),
    ).toBe(BRIDGE_TEST_WORLD_GENERATOR_ID);
  });

  test("throws on an unknown generator id", () => {
    expect(() =>
      resolveDefaultTerrainGeneratorId({
        raw_value: "no_such_generator",
        default_world_id: "lorahworld",
      }),
    ).toThrow(/unknown terrain generator/);
  });
});

describe("resolveDefaultMobSpawning", () => {
  test.each([undefined, "", "   "])(
    "defaults to 'standard' for ordinary worlds when the variable is %p",
    (raw_value) => {
      expect(
        resolveDefaultMobSpawning({
          raw_value,
          default_world_id: "lorahworld",
        }),
      ).toBe("standard");
    },
  );

  test.each([BRIDGE_TEST_WORLD_ID, FLAT_TEST_WORLD_ID])(
    "a default world id naming test world '%s' implies its no-mobs setting",
    (world_id) => {
      expect(
        resolveDefaultMobSpawning({
          raw_value: undefined,
          default_world_id: world_id,
        }),
      ).toBe("no-mobs");
    },
  );

  test("an explicitly configured setting wins over the test world's", () => {
    expect(
      resolveDefaultMobSpawning({
        raw_value: "standard",
        default_world_id: BRIDGE_TEST_WORLD_ID,
      }),
    ).toBe("standard");
  });

  test.each(["peaceful", "no-mobs"] as const)(
    "'%s' can be configured for any world",
    (setting) => {
      expect(
        resolveDefaultMobSpawning({
          raw_value: setting,
          default_world_id: "lorahworld",
        }),
      ).toBe(setting);
    },
  );

  test("throws on an unknown setting", () => {
    expect(() =>
      resolveDefaultMobSpawning({
        raw_value: "pacifist",
        default_world_id: "lorahworld",
      }),
    ).toThrow(/DEFAULT_MOB_SPAWNING/);
  });
});

describe("resolveDefaultMobDespawning", () => {
  test.each([undefined, "", "   "])(
    "defaults to 'distant' for ordinary worlds when the variable is %p",
    (raw_value) => {
      expect(
        resolveDefaultMobDespawning({
          raw_value,
          default_world_id: "lorahworld",
        }),
      ).toBe("distant");
    },
  );

  test.each([BRIDGE_TEST_WORLD_ID, FLAT_TEST_WORLD_ID])(
    "a default world id naming test world '%s' implies its never-despawn setting",
    (world_id) => {
      expect(
        resolveDefaultMobDespawning({
          raw_value: undefined,
          default_world_id: world_id,
        }),
      ).toBe("never");
    },
  );

  test("an explicitly configured setting wins over the test world's", () => {
    expect(
      resolveDefaultMobDespawning({
        raw_value: "distant",
        default_world_id: BRIDGE_TEST_WORLD_ID,
      }),
    ).toBe("distant");
  });

  test("'never' can be configured for any world (dungeon-style maps)", () => {
    expect(
      resolveDefaultMobDespawning({
        raw_value: "never",
        default_world_id: "lorahworld",
      }),
    ).toBe("never");
  });

  test("throws on an unknown setting", () => {
    expect(() =>
      resolveDefaultMobDespawning({
        raw_value: "sometimes",
        default_world_id: "lorahworld",
      }),
    ).toThrow(/DEFAULT_MOB_DESPAWNING/);
  });
});

describe("resolveDefaultAtmosphere", () => {
  test.each([undefined, "", "   "])(
    "defaults to the overworld for ordinary worlds when the variable is %p",
    (raw_value) => {
      expect(
        resolveDefaultAtmosphere({ raw_value, default_world_id: "lorahworld" }),
      ).toBe("overworld");
    },
  );

  test.each([BRIDGE_TEST_WORLD_ID, FLAT_TEST_WORLD_ID])(
    "a default world id naming test world '%s' implies its own atmosphere",
    (world_id) => {
      expect(
        resolveDefaultAtmosphere({ raw_value: undefined, default_world_id: world_id }),
      ).toBe(resolveTestWorld(world_id)!.atmosphere);
    },
  );

  test("'cavern' can be configured for any world (dungeon-style maps)", () => {
    expect(
      resolveDefaultAtmosphere({ raw_value: "cavern", default_world_id: "lorahworld" }),
    ).toBe("cavern");
    expect(
      resolveDefaultAtmosphere({ raw_value: " cavern ", default_world_id: FLAT_TEST_WORLD_ID }),
    ).toBe("cavern");
  });

  test("throws on an unknown atmosphere", () => {
    expect(() =>
      resolveDefaultAtmosphere({ raw_value: "underwater", default_world_id: "lorahworld" }),
    ).toThrow(/DEFAULT_ATMOSPHERE/);
  });
});

describe("resolveDefaultMovementFriction", () => {
  test.each([undefined, "", "   "])(
    "defaults to the shipped friction for ordinary worlds when both variables are %p",
    (raw_value) => {
      expect(
        resolveDefaultMovementFriction({
          raw_ground_friction: raw_value,
          raw_air_friction: raw_value,
          default_world_id: "lorahworld",
        }),
      ).toEqual({
        ground_friction: DEFAULT_GROUND_FRICTION,
        air_friction: DEFAULT_AIR_FRICTION,
      });
    },
  );

  test.each([BRIDGE_TEST_WORLD_ID, FLAT_TEST_WORLD_ID])(
    "a default world id naming test world '%s' implies its own friction",
    (world_id) => {
      expect(
        resolveDefaultMovementFriction({
          raw_ground_friction: undefined,
          raw_air_friction: undefined,
          default_world_id: world_id,
        }),
      ).toEqual(resolveTestWorld(world_id)!.movement_friction);
    },
  );

  test("each coefficient can be configured on its own", () => {
    expect(
      resolveDefaultMovementFriction({
        raw_ground_friction: "12.5",
        raw_air_friction: undefined,
        default_world_id: "lorahworld",
      }),
    ).toEqual({ ground_friction: 12.5, air_friction: DEFAULT_AIR_FRICTION });
    expect(
      resolveDefaultMovementFriction({
        raw_ground_friction: undefined,
        raw_air_friction: "0",
        default_world_id: BRIDGE_TEST_WORLD_ID,
      }),
    ).toEqual({
      ground_friction: resolveTestWorld(BRIDGE_TEST_WORLD_ID)!.movement_friction
        .ground_friction,
      air_friction: 0,
    });
  });

  test.each(["-1", "NaN", "Infinity", "sticky", "61"])(
    "throws on the invalid ground friction %p",
    (raw_ground_friction) => {
      expect(() =>
        resolveDefaultMovementFriction({
          raw_ground_friction,
          raw_air_friction: undefined,
          default_world_id: "lorahworld",
        }),
      ).toThrow(/DEFAULT_GROUND_FRICTION/);
    },
  );

  test("throws on an invalid air friction, naming its variable", () => {
    expect(() =>
      resolveDefaultMovementFriction({
        raw_ground_friction: undefined,
        raw_air_friction: "-0.5",
        default_world_id: "lorahworld",
      }),
    ).toThrow(/DEFAULT_AIR_FRICTION/);
  });
});

describe("toPublicServerConfig", () => {
  const runtimeConfig: LorahworldServerRuntimeConfig = {
    environment: "test",
    api_server_id: "lorahworld-server",
    dangerously_allow_insecure_uid_auth: true,
    game_server_password: "correct-horse-battery-staple",
    accepted_client_versions: ">=0.0.39",
    admin_uids: ["11111111-1111-1111-1111-111111111111"],
    perf: { report_interval_ms: 10_000, log_reports: false, slow_tick_warning_interval_ms: 10_000 },
    resource_url: "https://game.example.com",
    socket_ping_timeout_ms: 20_000,
    tutorial_world: "enabled",
    autosave_interval_ms: 60_000,
    shutdown_timeout_ms: 20_000,
    tickrate: 40,
    ticks_per_game_day: IN_GAME_DAY_TICKS,
    debug: false,
    game_server_port: 4269,
    server_name: "lorahworld-server",
    max_players: 8,
    respawn_time: 50,
    max_health: 100,
    max_mana: 100,
    chunk_size: DefaultChunkSize,
    chunk_render_distance: DefaultChunkRenderDistance,
    client_max_render_distance: DefaultClientMaxRenderDistance,
    default_world_id: "lorahworld",
    default_terrain_generator: DEFAULT_TERRAIN_GENERATOR_ID,
    default_mob_spawning: "standard",
    default_mob_despawning: "distant",
    default_ground_friction: 6,
    default_air_friction: 1.2,
    default_atmosphere: "overworld",
    default_dungeon_portals: "enabled",
    default_building: "enabled",
    default_pvp: "enabled",
    default_inventory_on_death: "keep_all",
  };

  test("strips the server-only fields and keeps everything else", () => {
    const publicConfig = toPublicServerConfig(runtimeConfig);
    expect("dangerously_allow_insecure_uid_auth" in publicConfig).toBe(false);
    expect("game_server_password" in publicConfig).toBe(false);
    expect("accepted_client_versions" in publicConfig).toBe(false);
    expect("admin_uids" in publicConfig).toBe(false);
    expect("perf" in publicConfig).toBe(false);
    expect("resource_url" in publicConfig).toBe(false);
    expect("socket_ping_timeout_ms" in publicConfig).toBe(false);
    expect("tutorial_world" in publicConfig).toBe(false);
    expect("autosave_interval_ms" in publicConfig).toBe(false);
    expect("shutdown_timeout_ms" in publicConfig).toBe(false);
    const {
      dangerously_allow_insecure_uid_auth: _flag,
      game_server_password: _password,
      accepted_client_versions: _accepted_client_versions,
      admin_uids: _admins,
      perf: _perf,
      resource_url: _resource_url,
      socket_ping_timeout_ms: _ping_timeout,
      tutorial_world: _tutorial,
      autosave_interval_ms: _autosave,
      shutdown_timeout_ms: _shutdown_timeout,
      ...expected
    } = runtimeConfig;
    expect(publicConfig).toEqual(expected);
  });

  test("never leaks who the admins are onto the wire", () => {
    const publicConfig = toPublicServerConfig(runtimeConfig);
    expect(JSON.stringify(publicConfig)).not.toContain(
      "11111111-1111-1111-1111-111111111111",
    );
  });

  test("never leaks the game server password onto the wire", () => {
    const publicConfig = toPublicServerConfig(runtimeConfig);
    expect(JSON.stringify(publicConfig)).not.toContain(
      "correct-horse-battery-staple",
    );
  });
});

describe("resolveDefaultInventoryOnDeath", () => {
  test.each([undefined, "", "   "])(
    "defaults to 'keep_all' for ordinary worlds when the variable is %p",
    (raw_value) => {
      expect(
        resolveDefaultInventoryOnDeath({
          raw_value,
          default_world_id: "lorahworld",
        }),
      ).toBe("keep_all");
    },
  );

  test.each([BRIDGE_TEST_WORLD_ID, FLAT_TEST_WORLD_ID])(
    "a default world id naming test world '%s' implies its keep_all rule",
    (world_id) => {
      expect(
        resolveDefaultInventoryOnDeath({
          raw_value: undefined,
          default_world_id: world_id,
        }),
      ).toBe("keep_all");
    },
  );

  test.each(["keep_all", "drop_all", "keep_equipment"])(
    "accepts the configured rule '%s'",
    (raw_value) => {
      expect(
        resolveDefaultInventoryOnDeath({
          raw_value: ` ${raw_value} `,
          default_world_id: "lorahworld",
        }),
      ).toBe(raw_value);
    },
  );

  test("rejects an unknown rule", () => {
    expect(() =>
      resolveDefaultInventoryOnDeath({
        raw_value: "drop_some",
        default_world_id: "lorahworld",
      }),
    ).toThrow(/DEFAULT_INVENTORY_ON_DEATH/);
  });
});

describe("resolveDefaultDungeonPortals", () => {
  test.each([undefined, "", "   "])(
    "defaults to 'enabled' for ordinary worlds when the variable is %p",
    (raw_value) => {
      expect(resolveDefaultDungeonPortals({ raw_value, default_world_id: "lorahworld" })).toBe(
        "enabled",
      );
    },
  );

  test.each([BRIDGE_TEST_WORLD_ID, FLAT_TEST_WORLD_ID])(
    "a default world id naming test world '%s' keeps rifts out",
    (world_id) => {
      expect(resolveDefaultDungeonPortals({ raw_value: undefined, default_world_id: world_id })).toBe(
        "disabled",
      );
    },
  );

  test("an explicit setting wins, and a typo is refused", () => {
    expect(resolveDefaultDungeonPortals({ raw_value: "disabled", default_world_id: "lorahworld" })).toBe(
      "disabled",
    );
    expect(resolveDefaultDungeonPortals({ raw_value: " enabled ", default_world_id: FLAT_TEST_WORLD_ID })).toBe(
      "enabled",
    );
    expect(() =>
      resolveDefaultDungeonPortals({ raw_value: "sometimes", default_world_id: "lorahworld" }),
    ).toThrow("DEFAULT_DUNGEON_PORTALS");
  });
});

describe("resolveDefaultBuilding", () => {
  test.each([undefined, "", "   "])(
    "defaults to 'enabled' when the variable is %p, test worlds included",
    (raw_value) => {
      expect(resolveDefaultBuilding({ raw_value, default_world_id: "lorahworld" })).toBe("enabled");
      expect(resolveDefaultBuilding({ raw_value, default_world_id: FLAT_TEST_WORLD_ID })).toBe(
        resolveTestWorld(FLAT_TEST_WORLD_ID)!.building,
      );
    },
  );

  test("an explicit setting wins, and a typo is refused", () => {
    expect(resolveDefaultBuilding({ raw_value: " disabled ", default_world_id: "lorahworld" })).toBe(
      "disabled",
    );
    expect(() => resolveDefaultBuilding({ raw_value: "creative", default_world_id: "lorahworld" })).toThrow(
      "DEFAULT_BUILDING",
    );
  });
});

describe("resolveTutorialSetting", () => {
  test("walks new characters through the tutorial unless a test world is the default", () => {
    for (const raw_value of [undefined, "", "   "]) {
      expect(resolveTutorialSetting({ raw_value, default_world_id: "lorahworld" })).toBe("enabled");
      // An e2e harness booting a fixture wants its players in the fixture
      expect(resolveTutorialSetting({ raw_value, default_world_id: FLAT_TEST_WORLD_ID })).toBe("disabled");
    }
  });

  test("takes an explicit setting either way, whatever the default world", () => {
    expect(resolveTutorialSetting({ raw_value: " disabled ", default_world_id: "lorahworld" })).toBe(
      "disabled",
    );
    expect(resolveTutorialSetting({ raw_value: "enabled", default_world_id: FLAT_TEST_WORLD_ID })).toBe(
      "enabled",
    );
  });

  test("refuses anything else", () => {
    expect(() => resolveTutorialSetting({ raw_value: "on", default_world_id: "lorahworld" })).toThrow(
      /TUTORIAL_WORLD/,
    );
  });
});

describe("resolveDefaultPvp", () => {
  test.each([undefined, "", "   "])(
    "defaults to 'enabled' when the variable is %p, test worlds included",
    (raw_value) => {
      expect(resolveDefaultPvp({ raw_value, default_world_id: "lorahworld" })).toBe("enabled");
      expect(resolveDefaultPvp({ raw_value, default_world_id: FLAT_TEST_WORLD_ID })).toBe(
        resolveTestWorld(FLAT_TEST_WORLD_ID)!.pvp,
      );
    },
  );

  test("an explicit setting wins, and a typo is refused", () => {
    expect(resolveDefaultPvp({ raw_value: " disabled ", default_world_id: "lorahworld" })).toBe(
      "disabled",
    );
    expect(() => resolveDefaultPvp({ raw_value: "on", default_world_id: "lorahworld" })).toThrow(
      "DEFAULT_PVP",
    );
  });
});
