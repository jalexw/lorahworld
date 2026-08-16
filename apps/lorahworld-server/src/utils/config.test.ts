import { describe, expect, test } from "bun:test";
import {
  parseAdminUids,
  parseGameServerPassword,
  parseInsecureUidAuthFlag,
  toPublicServerConfig,
  type LorahworldServerRuntimeConfig,
} from "./config";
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

describe("toPublicServerConfig", () => {
  const runtimeConfig: LorahworldServerRuntimeConfig = {
    environment: "test",
    api_server_id: "lorahworld-server",
    dangerously_allow_insecure_uid_auth: true,
    game_server_password: "correct-horse-battery-staple",
    admin_uids: ["11111111-1111-1111-1111-111111111111"],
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
  };

  test("strips the server-only fields and keeps everything else", () => {
    const publicConfig = toPublicServerConfig(runtimeConfig);
    expect("dangerously_allow_insecure_uid_auth" in publicConfig).toBe(false);
    expect("game_server_password" in publicConfig).toBe(false);
    expect("admin_uids" in publicConfig).toBe(false);
    const {
      dangerously_allow_insecure_uid_auth: _flag,
      game_server_password: _password,
      admin_uids: _admins,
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
