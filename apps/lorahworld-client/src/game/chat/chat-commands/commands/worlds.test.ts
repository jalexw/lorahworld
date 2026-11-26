import { describe, expect, test } from "bun:test";
import type GameServerConnection from "@/lib/GameServerConnection";
import type {
  QueryWorldsResponse,
  WorldOverview,
} from "@lorahworld/common/SocketEvents";
import { runChatCommand, type IChatCommandContext } from "../../chat-commands";
import { describeWorldListing } from "./worlds";

const flush = (): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, 0));

function overview(
  id: string,
  overrides: Partial<WorldOverview["world"]> = {},
  live: Pick<WorldOverview, "is_loaded" | "player_count"> = {
    is_loaded: false,
    player_count: 0,
  },
): WorldOverview {
  return {
    world: {
      type: "world-definition",
      id,
      name: id,
      terrain_generator: "biome_v1",
      time_epoch_ms: 1_700_000_000_000,
      time_override: null,
      mob_spawning: "standard",
      mob_despawning: "distant",
      inventory_on_death: "keep_all",
      ground_friction: 11,
      air_friction: 1.9,
      atmosphere: "overworld",
      dungeon_portals: "enabled",
      building: "enabled",
      pvp: "enabled",
      ...overrides,
    },
    dungeon: null,
    ...live,
  };
}

function worldsContext(
  answer: () => Promise<QueryWorldsResponse>,
): IChatCommandContext & { queries: number; systemMessages: string[] } {
  const systemMessages: string[] = [];
  const context = {
    queries: 0,
    systemMessages,
    connection: {} as GameServerConnection,
    uid: crypto.randomUUID(),
    isAdmin: true,
    addSystemMessage: (text: string): void => {
      systemMessages.push(text);
    },
    addCommandHelp: (): void => {},
    clearHistory: (): void => {},
    disconnect: (): void => {},
  };
  const connection: Partial<GameServerConnection> = {
    queryWorlds: (): Promise<QueryWorldsResponse> => {
      context.queries += 1;
      return answer();
    },
  };
  context.connection = connection as GameServerConnection;
  return context;
}

describe("/worlds", () => {
  test("lists every world by id with its generator, atmosphere and players", async () => {
    const context = worldsContext(() =>
      Promise.resolve({
        ok: true,
        worlds: [
          overview("lorahworld", {}, { is_loaded: true, player_count: 2 }),
          overview("deep_caves", {
            name: "The Deep Caves",
            terrain_generator: "hills_v1",
            atmosphere: "cavern",
          }),
          overview("far_realm", {}, { is_loaded: true, player_count: 1 }),
        ],
      }),
    );
    runChatCommand("/worlds", context);
    await flush();

    expect(context.queries).toBe(1);
    expect(context.systemMessages).toEqual([
      "3 worlds on this server:",
      '  deep_caves ("The Deep Caves") — hills_v1, cavern, not loaded',
      "  far_realm — biome_v1, overworld, loaded, 1 player",
      "  lorahworld — biome_v1, overworld, loaded, 2 players",
    ]);
  });

  test("prints the server's refusal for a non-admin", async () => {
    const context = worldsContext(() =>
      Promise.resolve({ ok: false, reason: "Only admins can list worlds." }),
    );
    runChatCommand("/worlds", context);
    await flush();
    expect(context.systemMessages).toEqual([
      "Could not list worlds: Only admins can list worlds.",
    ]);
  });

  test("reports a request that gets no answer", async () => {
    const context = worldsContext(() =>
      Promise.reject(new Error("No response from the server within 5000ms.")),
    );
    runChatCommand("/worlds", context);
    await flush();
    expect(context.systemMessages).toEqual([
      "Listing worlds failed: No response from the server within 5000ms.",
    ]);
  });
});

describe("describeWorldListing", () => {
  test("says so when no world is stored", () => {
    expect(describeWorldListing([])).toEqual([
      "No worlds are stored on this server.",
    ]);
  });

  test("tells a loaded but empty world from one that is not loaded", () => {
    expect(
      describeWorldListing([
        overview("lorahworld", {}, { is_loaded: true, player_count: 0 }),
      ]),
    ).toEqual([
      "1 world on this server:",
      "  lorahworld — biome_v1, overworld, loaded, no players",
    ]);
  });
});
