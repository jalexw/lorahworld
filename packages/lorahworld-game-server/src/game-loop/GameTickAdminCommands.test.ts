import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder, {
  createDefaultGameState,
  isValidGameState,
  type ILorahworldServerGameState,
  type TAdminPlayerCommandResult,
} from "@lorahworld/common/GameState";
import gameTick from "./game-tick";
import ServerConfigLoader from "@/tests/test-config";
import type { ILogger } from "@lorahworld/common/ILogger";
import { DEFAULT_WORLD_ID } from "@lorahworld/common/WorldDefinition";
import createNoOpGameTickStateBroadcaster from "@/tests/NoOpGameTickStateBroadcaster";
import type {
  AnnounceInventoryUpdatedEvent,
  WorldJoinRequest,
} from "@lorahworld/common/SocketEvents";
import type { PlayerStateUpdatedEvent } from "@lorahworld/common/player";
import { DefaultCharacterAppearance } from "@lorahworld/common/player";
import { countItemsOfType } from "@lorahworld/common/Inventory";
import { createAbilityWeaponKit } from "@lorahworld/common/ItemAbilities";
import {
  createMaxedSkillTreeProgress,
  skillTreeIds,
} from "@lorahworld/common/SkillTrees";

const server_config = ServerConfigLoader.load();

const logger: ILogger = {
  log: () => {},
  verbose: () => {},
  warn: console.warn,
  error: console.error,
};

function joinRequestFor(uid: string): WorldJoinRequest {
  return {
    type: "join",
    uid,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: uid,
      name: "admin-target",
      appearance: DefaultCharacterAppearance,
    },
  };
}

function stateWithSpawnedPlayer(uid: string): ILorahworldServerGameState {
  const builder = LorahworldServerGameStateBuilder.fromGameState({
    state: createDefaultGameState(DEFAULT_WORLD_ID),
    config: server_config,
    logger,
  });
  builder.joinGame(joinRequestFor(uid));
  builder.spawnPlayerImmediate(uid);
  return builder.exportState();
}

function capture() {
  const results: TAdminPlayerCommandResult[][] = [];
  const inventories: { event: AnnounceInventoryUpdatedEvent; to_uid: string }[] = [];
  const playerStates: PlayerStateUpdatedEvent[] = [];
  const broadcaster = createNoOpGameTickStateBroadcaster({
    inventoryUpdated: (event, to_uid) => inventories.push({ event, to_uid }),
    playerStateUpdated: (event) => playerStates.push(event),
  });
  return {
    results,
    inventories,
    playerStates,
    broadcaster,
    hooks: {
      onAdminPlayerCommandResults: (
        batch: readonly TAdminPlayerCommandResult[],
      ): void => {
        results.push([...batch]);
      },
    },
  };
}

describe("Game tick admin player commands", () => {
  test("a heal restores the player's health and answers through the hook", () => {
    const uid = crypto.randomUUID();
    const state = stateWithSpawnedPlayer(uid);
    state.player_states[uid]!.health = 7;
    const { results, playerStates, broadcaster, hooks } = capture();

    const result = gameTick({
      state,
      inputs: [{ type: "healPlayer", request_id: "heal-1", uid }],
      server_config,
      world_id: DEFAULT_WORLD_ID,
      world_time_epoch_ms: Date.now(),
      broadcaster,
      logger,
      hooks,
    });

    expect(isValidGameState(result.state)).toBeTrue();
    expect(result.state.player_states[uid]!.health).toBe(server_config.max_health);
    expect(results).toEqual([
      [
        {
          request_id: "heal-1",
          ok: true,
          type: "healPlayer",
          uid,
          health: server_config.max_health,
          max_health: server_config.max_health,
        },
      ],
    ]);
    // The tick's state broadcast already carries the healed value
    expect(playerStates.find((event) => event.uid === uid)?.health).toBe(
      server_config.max_health,
    );
  });

  test("a give lands in the inventory, is broadcast to its owner, then answered", () => {
    const uid = crypto.randomUUID();
    const state = stateWithSpawnedPlayer(uid);
    const { results, inventories, broadcaster, hooks } = capture();
    const order: string[] = [];

    const result = gameTick({
      state,
      inputs: [
        {
          type: "giveItem",
          request_id: "give-1",
          uid,
          item_type_id: "stone_block",
          quantity: 70,
        },
      ],
      server_config,
      world_id: DEFAULT_WORLD_ID,
      world_time_epoch_ms: Date.now(),
      broadcaster: {
        ...broadcaster,
        inventoryUpdated: (event, to_uid): void => {
          order.push("inventoryUpdated");
          broadcaster.inventoryUpdated(event, to_uid);
        },
      },
      logger,
      hooks: {
        onAdminPlayerCommandResults: (batch): void => {
          order.push("results");
          hooks.onAdminPlayerCommandResults(batch);
        },
      },
    });

    expect(isValidGameState(result.state)).toBeTrue();
    expect(
      countItemsOfType(result.state.player_inventories[uid]!.slots, "stone_block"),
    ).toBe(70);
    expect(inventories).toHaveLength(1);
    expect(inventories[0]!.to_uid).toBe(uid);
    expect(countItemsOfType(inventories[0]!.event.slots, "stone_block")).toBe(70);
    expect(results).toEqual([
      [
        {
          request_id: "give-1",
          ok: true,
          type: "giveItem",
          uid,
          item_type_id: "stone_block",
          given: 70,
          remaining: 0,
        },
      ],
    ]);
    // Effects reach clients before the admin hears back
    expect(order).toEqual(["inventoryUpdated", "results"]);
  });

  test("a command aimed at a player leaving this tick is still answered", () => {
    const uid = crypto.randomUUID();
    const state = stateWithSpawnedPlayer(uid);
    const { results, broadcaster, hooks } = capture();

    const result = gameTick({
      state,
      // The loop gathers departures ahead of discrete actions, so a command
      // aimed at a leaving player runs after they are gone — and must still
      // be answered rather than filtered out with their other inputs
      inputs: [
        { type: "playerLeft", uid, server_tick: 0 },
        { type: "healPlayer", request_id: "heal-gone", uid },
      ],
      server_config,
      world_id: DEFAULT_WORLD_ID,
      world_time_epoch_ms: Date.now(),
      broadcaster,
      logger,
      hooks,
    });

    expect(result.state.users).not.toContain(uid);
    expect(results).toEqual([
      [{ request_id: "heal-gone", ok: false, code: "not_in_world" }],
    ]);
  });

  test("granted skill experience reaches the player, then the admin hears back", () => {
    const uid = crypto.randomUUID();
    const { results, broadcaster, hooks } = capture();
    const order: string[] = [];
    const skills: { experience: number | undefined; to_uid: string }[] = [];

    const result = gameTick({
      state: stateWithSpawnedPlayer(uid),
      inputs: [
        {
          type: "grantSkillExperience",
          request_id: "xp-1",
          uid,
          tree_id: "archery",
          amount: 80,
        },
      ],
      server_config,
      world_id: DEFAULT_WORLD_ID,
      world_time_epoch_ms: Date.now(),
      broadcaster: {
        ...broadcaster,
        skillsUpdated: (event, to_uid): void => {
          order.push("skillsUpdated");
          skills.push({ experience: event.skills.archery?.experience, to_uid });
        },
      },
      logger,
      hooks: {
        onAdminPlayerCommandResults: (batch): void => {
          order.push("results");
          hooks.onAdminPlayerCommandResults(batch);
        },
      },
    });

    expect(result.state.player_skills[uid]?.archery?.experience).toBe(80);
    expect(skills).toEqual([{ experience: 80, to_uid: uid }]);
    expect(results).toEqual([
      [
        {
          request_id: "xp-1",
          ok: true,
          type: "grantSkillExperience",
          uid,
          tree_id: "archery",
          experience: 80,
          level: 2,
        },
      ],
    ]);
    expect(order).toEqual(["skillsUpdated", "results"]);
  });

  test("the loadout maxes the trees and arms the player, then the admin hears back", () => {
    const uid = crypto.randomUUID();
    const { results, inventories, broadcaster, hooks } = capture();
    const order: string[] = [];
    const skillEvents: string[] = [];

    const result = gameTick({
      state: stateWithSpawnedPlayer(uid),
      inputs: [{ type: "grantLoadout", request_id: "loadout-1", uid }],
      server_config,
      world_id: DEFAULT_WORLD_ID,
      world_time_epoch_ms: Date.now(),
      broadcaster: {
        ...broadcaster,
        skillsUpdated: (_event, to_uid): void => {
          order.push("skillsUpdated");
          skillEvents.push(to_uid);
        },
        inventoryUpdated: (event, to_uid): void => {
          order.push("inventoryUpdated");
          broadcaster.inventoryUpdated(event, to_uid);
        },
      },
      logger,
      hooks: {
        onAdminPlayerCommandResults: (batch): void => {
          order.push("results");
          hooks.onAdminPlayerCommandResults(batch);
        },
      },
    });

    expect(isValidGameState(result.state)).toBeTrue();
    const kit = createAbilityWeaponKit();
    for (const tree_id of skillTreeIds) {
      expect(result.state.player_skills[uid]?.[tree_id]).toEqual(
        createMaxedSkillTreeProgress(tree_id),
      );
    }
    expect(skillEvents).toEqual([uid]);
    expect(inventories.map(({ to_uid }) => to_uid)).toEqual([uid]);
    const slots = result.state.player_inventories[uid]!.slots;
    kit.forEach(({ item_type_id, abilities }, index) => {
      expect(slots[index]).toMatchObject({ item_type_id, abilities: [...abilities] });
    });
    expect(results).toEqual([
      [
        {
          request_id: "loadout-1",
          ok: true,
          type: "grantLoadout",
          uid,
          skill_trees: [...skillTreeIds],
          weapons: kit.map(({ item_type_id, abilities }, index) => ({
            item_type_id,
            inventory_slot: index,
            abilities: [...abilities],
          })),
          not_given: [],
        },
      ],
    ]);
    expect(order.at(-1)).toBe("results");
  });

  test("the hook is not fired on a tick without admin commands", () => {
    const uid = crypto.randomUUID();
    const { results, broadcaster, hooks } = capture();
    gameTick({
      state: stateWithSpawnedPlayer(uid),
      inputs: [],
      server_config,
      world_id: DEFAULT_WORLD_ID,
      world_time_epoch_ms: Date.now(),
      broadcaster,
      logger,
      hooks,
    });
    expect(results).toHaveLength(0);
  });
});
