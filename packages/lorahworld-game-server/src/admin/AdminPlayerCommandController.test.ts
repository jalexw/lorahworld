import { describe, expect, test } from "bun:test";
import AdminPlayerCommandController, {
  type IAdminPlayerCommandWorlds,
} from "./AdminPlayerCommandController";
import type { IConnectedPlayer } from "@/world/WorldManager";
import type { TAdminPlayerCommandSpec } from "@/world/WorldHandle";
import type {
  TAdminPlayerCommandFailureCode,
  TAdminPlayerCommandResult,
} from "@lorahworld/common/GameState";
import type { ILogger } from "@lorahworld/common/ILogger";
import type { GameModeId } from "@lorahworld/common/GameModes";

const ADMIN_UID = "11111111-1111-4111-8111-111111111111";
const BOB_UID = "22222222-2222-4222-8222-222222222222";
const ADMIN_SOCKET = "socket-admin";

const noopLogger: ILogger = {
  log: () => {},
  warn: () => {},
  error: () => {},
  verbose: () => {},
};

const ADMIN_PLAYER: IConnectedPlayer = {
  uid: ADMIN_UID,
  world_id: "lorahworld",
  character_name: "Admiral Admin",
};
const BOB: IConnectedPlayer = {
  uid: BOB_UID,
  world_id: "other_world",
  character_name: "Bob the Builder",
};

interface IRanCommand {
  world_id: string;
  spec: TAdminPlayerCommandSpec;
}

/**
 * Fake WorldManager slice: the admin's socket is playing (unless told
 * otherwise), Bob is findable by name or uid, and the "game loop" answers
 * with whatever `answer` says (success by default).
 */
function setup(opts?: {
  adminPlaying?: boolean;
  failure?: TAdminPlayerCommandFailureCode;
  remaining?: number;
  /** Who the admins table lists (the requester always is: the socket layer checked). */
  admins?: readonly string[];
}) {
  const ran: IRanCommand[] = [];
  const godMode = new Set<string>();
  const gameModes = new Map<string, GameModeId>();
  const worlds: IAdminPlayerCommandWorlds = {
    isPlayerInGodMode: (uid: string): boolean => godMode.has(uid),
    setPlayerGodMode: (uid: string, enabled: boolean): void => {
      if (enabled) godMode.add(uid);
      else godMode.delete(uid);
    },
    setPlayerGameMode: (uid: string, game_mode: GameModeId): void => {
      gameModes.set(uid, game_mode);
    },
    getSocketPlayer: (socketId: string): IConnectedPlayer | null =>
      socketId === ADMIN_SOCKET && (opts?.adminPlaying ?? true)
        ? ADMIN_PLAYER
        : null,
    findConnectedPlayer: (target: string): IConnectedPlayer | null => {
      const wanted: string = target.toLowerCase();
      for (const player of [ADMIN_PLAYER, BOB]) {
        if (
          player.uid === target ||
          player.character_name.toLowerCase() === wanted
        ) {
          return player;
        }
      }
      return null;
    },
    runAdminPlayerCommand: (
      world_id: string,
      spec: TAdminPlayerCommandSpec,
    ): Promise<TAdminPlayerCommandResult> => {
      ran.push({ world_id, spec });
      const request_id = "req";
      if (opts?.failure) {
        return Promise.resolve({ request_id, ok: false, code: opts.failure });
      }
      if (spec.type === "healPlayer") {
        return Promise.resolve({
          request_id,
          ok: true,
          type: "healPlayer",
          uid: spec.uid,
          health: 100,
          max_health: 100,
        });
      }
      if (spec.type === "grantSkillExperience") {
        return Promise.resolve({
          request_id,
          ok: true,
          type: "grantSkillExperience",
          uid: spec.uid,
          tree_id: spec.tree_id,
          experience: spec.amount,
          level: 2,
        });
      }
      if (spec.type === "grantLoadout") {
        return Promise.resolve({
          request_id,
          ok: true,
          type: "grantLoadout",
          uid: spec.uid,
          skill_trees: ["archery", "stamina"],
          weapons: [
            {
              item_type_id: "iron_sword",
              inventory_slot: 0,
              abilities: ["crushing_blow", "whirlwind"],
            },
          ],
          not_given: ["fire_staff"],
        });
      }
      if (spec.type === "setGodMode") {
        return Promise.resolve({
          request_id,
          ok: true,
          type: "setGodMode",
          uid: spec.uid,
          enabled: spec.enabled,
        });
      }
      if (spec.type === "setGameMode") {
        return Promise.resolve({
          request_id,
          ok: true,
          type: "setGameMode",
          uid: spec.uid,
          game_mode: spec.game_mode,
          previous: gameModes.get(spec.uid) ?? "survival",
        });
      }
      if (spec.type === "placePrefab") {
        return Promise.resolve({
          request_id,
          ok: true,
          type: "placePrefab",
          uid: spec.uid,
          prefab_id: spec.prefab_id,
          placed: 330,
          cleared: 12,
          bounds: { min: [-4, 0, -5], max: [4, 9, 5] },
        });
      }
      if (spec.type === "editTerrain") {
        return Promise.resolve({
          request_id,
          ok: true,
          type: "editTerrain",
          uid: spec.uid,
          tool: spec.tool,
          vertices: 29,
          tiles: 2,
          ground_cover: 3,
        });
      }
      if (spec.type === "openDungeonPortal") {
        return Promise.resolve({
          request_id,
          ok: true,
          type: "openDungeonPortal",
          uid: spec.uid,
          dungeon_world_id: "dungeon-abcdefghijkl",
          dungeon_type_id: spec.dungeon_type_id ?? "catacombs",
          position: [4, 0, 9],
        });
      }
      const remaining: number = opts?.remaining ?? 0;
      return Promise.resolve({
        request_id,
        ok: true,
        type: "giveItem",
        uid: spec.uid,
        item_type_id: spec.item_type_id,
        given: spec.quantity - remaining,
        remaining,
      });
    },
  };
  const admins = new Set<string>([ADMIN_UID, ...(opts?.admins ?? [])]);
  const controller = new AdminPlayerCommandController({
    worlds,
    admins: { isAdmin: (uid: string): Promise<boolean> => Promise.resolve(admins.has(uid)) },
    logger: noopLogger,
  });
  return { controller, ran, godMode, gameModes };
}

describe("AdminPlayerCommandController.healPlayer", () => {
  test("heals the requester in their own world when no target is named", async () => {
    const { controller, ran } = setup();
    const response = await controller.healPlayer({
      socket_id: ADMIN_SOCKET,
      admin_uid: ADMIN_UID,
    });
    expect(ran).toEqual([
      { world_id: "lorahworld", spec: { type: "healPlayer", uid: ADMIN_UID } },
    ]);
    expect(response).toEqual({
      ok: true,
      target: {
        uid: ADMIN_UID,
        character_name: "Admiral Admin",
        world: "lorahworld",
      },
      health: 100,
      max_health: 100,
    });
  });

  test("finds a named player by character name, case-insensitively, in their own world", async () => {
    const { controller, ran } = setup();
    const response = await controller.healPlayer({
      socket_id: ADMIN_SOCKET,
      admin_uid: ADMIN_UID,
      target: "bob THE builder",
    });
    expect(ran[0]).toEqual({
      world_id: "other_world",
      spec: { type: "healPlayer", uid: BOB_UID },
    });
    expect(response).toMatchObject({
      ok: true,
      target: { uid: BOB_UID, character_name: "Bob the Builder", world: "other_world" },
    });
  });

  test("finds a named player by uid", async () => {
    const { controller, ran } = setup();
    await controller.healPlayer({
      socket_id: ADMIN_SOCKET,
      admin_uid: ADMIN_UID,
      target: BOB_UID,
    });
    expect(ran[0]?.spec.uid).toBe(BOB_UID);
  });

  test("refuses a requester who is not playing and names nobody", async () => {
    const { controller, ran } = setup({ adminPlaying: false });
    const response = await controller.healPlayer({
      socket_id: ADMIN_SOCKET,
      admin_uid: ADMIN_UID,
    });
    expect(ran).toHaveLength(0);
    expect(response).toEqual({
      ok: false,
      reason: "Join a world first, or name the player to act on.",
    });
  });

  test("an admin in the lobby can still heal a named player", async () => {
    const { controller, ran } = setup({ adminPlaying: false });
    const response = await controller.healPlayer({
      socket_id: ADMIN_SOCKET,
      admin_uid: ADMIN_UID,
      target: "Bob the Builder",
    });
    expect(ran).toHaveLength(1);
    expect(response.ok).toBe(true);
  });

  test("refuses an unknown player without running anything", async () => {
    const { controller, ran } = setup();
    const response = await controller.healPlayer({
      socket_id: ADMIN_SOCKET,
      admin_uid: ADMIN_UID,
      target: "Nobody",
    });
    expect(ran).toHaveLength(0);
    expect(response).toEqual({
      ok: false,
      reason: "No player named 'Nobody' is playing right now.",
    });
  });

  test("phrases the game loop's refusals for the admin, about them or the target", async () => {
    const cases: [TAdminPlayerCommandFailureCode, string, string][] = [
      ["dead", "You are dead — respawning restores full health.", "Bob the Builder is dead — respawning restores full health."],
      ["not_spawned", "You have not spawned yet.", "Bob the Builder has not spawned yet."],
      ["not_in_world", "You are no longer in world 'lorahworld'.", "Bob the Builder is no longer in world 'other_world'."],
      ["world_unavailable", "World 'lorahworld' is not running.", "World 'other_world' is not running."],
      ["timed_out", "World 'lorahworld' did not answer in time.", "World 'other_world' did not answer in time."],
    ];
    for (const [failure, aboutSelf, aboutBob] of cases) {
      const { controller } = setup({ failure });
      expect(
        await controller.healPlayer({ socket_id: ADMIN_SOCKET, admin_uid: ADMIN_UID }),
      ).toEqual({ ok: false, reason: aboutSelf });
      expect(
        await controller.healPlayer({
          socket_id: ADMIN_SOCKET,
          admin_uid: ADMIN_UID,
          target: "Bob the Builder",
        }),
      ).toEqual({ ok: false, reason: aboutBob });
    }
  });
});

describe("AdminPlayerCommandController.giveItem", () => {
  test("gives to the requester and reports the count", async () => {
    const { controller, ran } = setup();
    const response = await controller.giveItem({
      socket_id: ADMIN_SOCKET,
      admin_uid: ADMIN_UID,
      item_type_id: "dirt_block",
      quantity: 12,
    });
    expect(ran).toEqual([
      {
        world_id: "lorahworld",
        spec: {
          type: "giveItem",
          uid: ADMIN_UID,
          item_type_id: "dirt_block",
          quantity: 12,
        },
      },
    ]);
    expect(response).toEqual({
      ok: true,
      target: {
        uid: ADMIN_UID,
        character_name: "Admiral Admin",
        world: "lorahworld",
      },
      item_type_id: "dirt_block",
      given: 12,
      remaining: 0,
    });
  });

  test("gives to a named player in their world and reports what did not fit", async () => {
    const { controller, ran } = setup({ remaining: 5 });
    const response = await controller.giveItem({
      socket_id: ADMIN_SOCKET,
      admin_uid: ADMIN_UID,
      item_type_id: "stone_block",
      quantity: 70,
      target: "bob the builder",
    });
    expect(ran[0]?.world_id).toBe("other_world");
    expect(ran[0]?.spec.uid).toBe(BOB_UID);
    expect(response).toMatchObject({ ok: true, given: 65, remaining: 5 });
  });

  test("phrases a full inventory about the right person", async () => {
    const { controller } = setup({ failure: "inventory_full" });
    expect(
      await controller.giveItem({
        socket_id: ADMIN_SOCKET,
        admin_uid: ADMIN_UID,
        item_type_id: "dirt_block",
        quantity: 1,
      }),
    ).toEqual({ ok: false, reason: "Your inventory is full." });
    expect(
      await controller.giveItem({
        socket_id: ADMIN_SOCKET,
        admin_uid: ADMIN_UID,
        item_type_id: "dirt_block",
        quantity: 1,
        target: "Bob the Builder",
      }),
    ).toEqual({ ok: false, reason: "Bob the Builder's inventory is full." });
  });

  test("refuses an unknown player without running anything", async () => {
    const { controller, ran } = setup();
    const response = await controller.giveItem({
      socket_id: ADMIN_SOCKET,
      admin_uid: ADMIN_UID,
      item_type_id: "dirt_block",
      quantity: 1,
      target: "Nobody",
    });
    expect(ran).toHaveLength(0);
    expect(response.ok).toBe(false);
  });
});

describe("AdminPlayerCommandController.grantSkillExperience", () => {
  test("trains the requester's tree and reports its experience and level", async () => {
    const { controller, ran } = setup();
    const response = await controller.grantSkillExperience({
      socket_id: ADMIN_SOCKET,
      admin_uid: ADMIN_UID,
      tree_id: "archery",
      amount: 80,
    });
    expect(ran).toEqual([
      {
        world_id: "lorahworld",
        spec: {
          type: "grantSkillExperience",
          uid: ADMIN_UID,
          tree_id: "archery",
          amount: 80,
        },
      },
    ]);
    expect(response).toEqual({
      ok: true,
      target: {
        uid: ADMIN_UID,
        character_name: "Admiral Admin",
        world: "lorahworld",
      },
      tree_id: "archery",
      experience: 80,
      level: 2,
    });
  });

  test("trains a named player in their own world", async () => {
    const { controller, ran } = setup();
    await controller.grantSkillExperience({
      socket_id: ADMIN_SOCKET,
      admin_uid: ADMIN_UID,
      tree_id: "archery",
      amount: 5,
      target: "bob the builder",
    });
    expect(ran[0]?.world_id).toBe("other_world");
    expect(ran[0]?.spec).toMatchObject({ uid: BOB_UID });
  });

  test("phrases a player who left the world about the right person", async () => {
    const { controller } = setup({ failure: "not_in_world" });
    expect(
      await controller.grantSkillExperience({
        socket_id: ADMIN_SOCKET,
        admin_uid: ADMIN_UID,
        tree_id: "archery",
        amount: 5,
        target: "Bob the Builder",
      }),
    ).toEqual({
      ok: false,
      reason: "Bob the Builder is no longer in world 'other_world'.",
    });
  });
});

describe("AdminPlayerCommandController.grantLoadout", () => {
  test("empowers the requester and reports the trees and weapons", async () => {
    const { controller, ran } = setup();
    const response = await controller.grantLoadout({
      socket_id: ADMIN_SOCKET,
      admin_uid: ADMIN_UID,
    });
    expect(ran).toEqual([
      { world_id: "lorahworld", spec: { type: "grantLoadout", uid: ADMIN_UID } },
    ]);
    expect(response).toEqual({
      ok: true,
      target: {
        uid: ADMIN_UID,
        character_name: "Admiral Admin",
        world: "lorahworld",
      },
      skill_trees: ["archery", "stamina"],
      weapons: [
        {
          item_type_id: "iron_sword",
          inventory_slot: 0,
          abilities: ["crushing_blow", "whirlwind"],
        },
      ],
      not_given: ["fire_staff"],
    });
  });

  test("empowers a named player in their own world", async () => {
    const { controller, ran } = setup();
    await controller.grantLoadout({
      socket_id: ADMIN_SOCKET,
      admin_uid: ADMIN_UID,
      target: BOB_UID,
    });
    expect(ran).toEqual([
      { world_id: "other_world", spec: { type: "grantLoadout", uid: BOB_UID } },
    ]);
  });

  test("refuses an admin who is not playing and names nobody", async () => {
    const { controller, ran } = setup({ adminPlaying: false });
    expect(
      await controller.grantLoadout({
        socket_id: ADMIN_SOCKET,
        admin_uid: ADMIN_UID,
      }),
    ).toEqual({
      ok: false,
      reason: "Join a world first, or name the player to act on.",
    });
    expect(ran).toHaveLength(0);
  });

  test("phrases the world not answering", async () => {
    const { controller } = setup({ failure: "timed_out" });
    expect(
      await controller.grantLoadout({
        socket_id: ADMIN_SOCKET,
        admin_uid: ADMIN_UID,
      }),
    ).toEqual({
      ok: false,
      reason: "World 'lorahworld' did not answer in time.",
    });
  });
});

describe("AdminPlayerCommandController.setGodMode", () => {
  test("toggles the requester's god mode in their world, and remembers it for the next", async () => {
    const { controller, ran, godMode } = setup();
    const on = await controller.setGodMode({ socket_id: ADMIN_SOCKET, admin_uid: ADMIN_UID });
    expect(on).toEqual({
      ok: true,
      target: { uid: ADMIN_UID, character_name: "Admiral Admin", world: "lorahworld" },
      enabled: true,
    });
    expect(godMode.has(ADMIN_UID)).toBe(true);
    const off = await controller.setGodMode({ socket_id: ADMIN_SOCKET, admin_uid: ADMIN_UID });
    expect(off).toMatchObject({ ok: true, enabled: false });
    expect(godMode.has(ADMIN_UID)).toBe(false);
    expect(ran.map(({ spec }) => spec)).toEqual([
      { type: "setGodMode", uid: ADMIN_UID, enabled: true },
      { type: "setGodMode", uid: ADMIN_UID, enabled: false },
    ]);
  });

  test("sets a named player's god mode as asked, in their own world", async () => {
    const { controller, ran, godMode } = setup();
    for (const enabled of [true, true, false]) {
      await controller.setGodMode({ socket_id: ADMIN_SOCKET, admin_uid: ADMIN_UID, target: "bob the builder", enabled });
    }
    expect(ran.map(({ world_id, spec }) => [world_id, spec])).toEqual([
      ["other_world", { type: "setGodMode", uid: BOB_UID, enabled: true }],
      ["other_world", { type: "setGodMode", uid: BOB_UID, enabled: true }],
      ["other_world", { type: "setGodMode", uid: BOB_UID, enabled: false }],
    ]);
    expect(godMode.has(BOB_UID)).toBe(false);
  });

  test("remembers nothing when the world refuses", async () => {
    const { controller, godMode } = setup({ failure: "not_in_world" });
    const response = await controller.setGodMode({ socket_id: ADMIN_SOCKET, admin_uid: ADMIN_UID, enabled: true });
    expect(response.ok).toBe(false);
    expect(godMode.size).toBe(0);
  });
});

describe("AdminPlayerCommandController.setGameMode", () => {
  test("puts the requester in a game mode in their world, and remembers it for the next", async () => {
    const { controller, ran, gameModes } = setup();
    const response = await controller.setGameMode({
      socket_id: ADMIN_SOCKET,
      admin_uid: ADMIN_UID,
      game_mode: "spectator",
    });
    expect(response).toEqual({
      ok: true,
      target: { uid: ADMIN_UID, character_name: "Admiral Admin", world: "lorahworld" },
      game_mode: "spectator",
      previous: "survival",
    });
    expect(gameModes.get(ADMIN_UID)).toBe("spectator");
    expect(ran).toEqual([
      { world_id: "lorahworld", spec: { type: "setGameMode", uid: ADMIN_UID, game_mode: "spectator" } },
    ]);
    const back = await controller.setGameMode({
      socket_id: ADMIN_SOCKET,
      admin_uid: ADMIN_UID,
      game_mode: "survival",
    });
    expect(back).toMatchObject({ ok: true, game_mode: "survival", previous: "spectator" });
    expect(gameModes.get(ADMIN_UID)).toBe("survival");
  });

  test("switches a named player in their own world", async () => {
    const { controller, ran } = setup();
    await controller.setGameMode({
      socket_id: ADMIN_SOCKET,
      admin_uid: ADMIN_UID,
      target: "bob the builder",
      game_mode: "spectator",
    });
    expect(ran).toEqual([
      { world_id: "other_world", spec: { type: "setGameMode", uid: BOB_UID, game_mode: "spectator" } },
    ]);
  });

  test("remembers nothing when the world refuses", async () => {
    const { controller, gameModes } = setup({ failure: "not_in_world" });
    const response = await controller.setGameMode({
      socket_id: ADMIN_SOCKET,
      admin_uid: ADMIN_UID,
      game_mode: "spectator",
    });
    expect(response.ok).toBe(false);
    expect(gameModes.size).toBe(0);
  });

  test("refuses an admin who is not playing and names nobody", async () => {
    const { controller, ran } = setup({ adminPlaying: false });
    const response = await controller.setGameMode({
      socket_id: ADMIN_SOCKET,
      admin_uid: ADMIN_UID,
      game_mode: "spectator",
    });
    expect(response.ok).toBe(false);
    expect(ran).toEqual([]);
  });
});

describe("AdminPlayerCommandController.setGameMode into the map editor", () => {
  test("puts the requesting admin in it", async () => {
    const { controller, gameModes } = setup();
    const response = await controller.setGameMode({
      socket_id: ADMIN_SOCKET,
      admin_uid: ADMIN_UID,
      game_mode: "map-editor",
    });
    expect(response).toMatchObject({ ok: true, game_mode: "map-editor" });
    expect(gameModes.get(ADMIN_UID)).toBe("map-editor");
  });

  test("puts another admin in it, but never a player who is not one", async () => {
    const refused = setup();
    const response = await refused.controller.setGameMode({
      socket_id: ADMIN_SOCKET,
      admin_uid: ADMIN_UID,
      target: "bob the builder",
      game_mode: "map-editor",
    });
    expect(response).toEqual({
      ok: false,
      reason: "Bob the Builder is not an admin: only admins can be put in Map Editor mode.",
    });
    expect(refused.ran).toEqual([]);
    expect(refused.gameModes.size).toBe(0);
    const allowed = setup({ admins: [BOB_UID] });
    await allowed.controller.setGameMode({
      socket_id: ADMIN_SOCKET,
      admin_uid: ADMIN_UID,
      target: "bob the builder",
      game_mode: "map-editor",
    });
    expect(allowed.gameModes.get(BOB_UID)).toBe("map-editor");
  });
});

describe("AdminPlayerCommandController's map editor tools", () => {
  test("set a prefab down in the requester's own world", async () => {
    const { controller, ran } = setup();
    const response = await controller.placePrefab({
      socket_id: ADMIN_SOCKET,
      admin_uid: ADMIN_UID,
      prefab_id: "cottage",
      anchor: [3, 0, 4],
      rotation: 1,
      seed: 9,
    });
    expect(ran).toEqual([
      {
        world_id: "lorahworld",
        spec: { type: "placePrefab", uid: ADMIN_UID, prefab_id: "cottage", anchor: [3, 0, 4], rotation: 1, seed: 9 },
      },
    ]);
    expect(response).toEqual({
      ok: true,
      prefab_id: "cottage",
      placed: 330,
      cleared: 12,
      bounds: { min: [-4, 0, -5], max: [4, 9, 5] },
    });
  });

  test("stroke the terrain brush in the requester's own world", async () => {
    const { controller, ran } = setup();
    const response = await controller.editTerrain({
      socket_id: ADMIN_SOCKET,
      admin_uid: ADMIN_UID,
      tool: "flatten",
      center: [1.5, 2.5],
      radius: 4,
      level: 3,
    });
    expect(ran).toEqual([
      {
        world_id: "lorahworld",
        spec: { type: "editTerrain", uid: ADMIN_UID, tool: "flatten", center: [1.5, 2.5], radius: 4, level: 3 },
      },
    ]);
    expect(response).toEqual({ ok: true, tool: "flatten", vertices: 29, tiles: 2, ground_cover: 3 });
  });

  test("say why the world refused", async () => {
    const { controller } = setup({ failure: "not_map_editor" });
    const response = await controller.editTerrain({
      socket_id: ADMIN_SOCKET,
      admin_uid: ADMIN_UID,
      tool: "raise",
      center: [0, 0],
      radius: 2,
    });
    expect(response).toEqual({
      ok: false,
      reason: "You are not in Map Editor mode — /gamemode map-editor first.",
    });
  });
});

describe("AdminPlayerCommandController.openDungeonPortal", () => {
  test("opens a rift beside the requester, to the named dungeon", async () => {
    const { controller, ran } = setup();
    const response = await controller.openDungeonPortal({
      socket_id: ADMIN_SOCKET,
      admin_uid: ADMIN_UID,
      dungeon_type_id: "old_crypt",
    });
    expect(ran).toEqual([
      {
        world_id: "lorahworld",
        spec: { type: "openDungeonPortal", uid: ADMIN_UID, dungeon_type_id: "old_crypt" },
      },
    ]);
    expect(response).toEqual({
      ok: true,
      target: { uid: ADMIN_UID, character_name: ADMIN_PLAYER.character_name, world: "lorahworld" },
      dungeon_type_id: "old_crypt",
      dungeon_world_id: "dungeon-abcdefghijkl",
      position: [4, 0, 9],
    });
  });

  test("leaves the dungeon to the roll when none is named", async () => {
    const { controller, ran } = setup();
    await controller.openDungeonPortal({ socket_id: ADMIN_SOCKET, admin_uid: ADMIN_UID });
    expect(ran[0]!.spec).toEqual({ type: "openDungeonPortal", uid: ADMIN_UID });
  });

  test("phrases a player inside a dungeon, or without room beside them", async () => {
    expect(
      await setup({ failure: "in_dungeon" }).controller.openDungeonPortal({
        socket_id: ADMIN_SOCKET,
        admin_uid: ADMIN_UID,
      }),
    ).toEqual({ ok: false, reason: "You are inside a dungeon — rifts only open outside them." });
    expect(
      await setup({ failure: "no_room" }).controller.openDungeonPortal({
        socket_id: ADMIN_SOCKET,
        admin_uid: ADMIN_UID,
        target: BOB_UID,
      }),
    ).toEqual({
      ok: false,
      reason: `There is no level, clear ground beside ${BOB.character_name} for a rift.`,
    });
  });
});
