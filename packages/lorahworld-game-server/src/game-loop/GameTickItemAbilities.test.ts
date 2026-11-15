import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder, {
  createDefaultGameState,
  type ILorahworldServerGameState,
  isValidGameState,
} from "@lorahworld/common/GameState";
import gameTick from "./game-tick";
import ServerConfigLoader from "@/tests/test-config";
import type { ILogger } from "@lorahworld/common/ILogger";
import { DEFAULT_WORLD_ID } from "@lorahworld/common/WorldDefinition";
import createNoOpGameTickStateBroadcaster from "@/tests/NoOpGameTickStateBroadcaster";
import type {
  AnnounceInventoryUpdatedEvent,
  AnnounceProjectileSpawnedEvent,
  WorldJoinRequest,
} from "@lorahworld/common/SocketEvents";
import { DefaultCharacterAppearance } from "@lorahworld/common/player";
import { createInventoryItem } from "@lorahworld/common/Inventory";
import { getSpellDefinition, getSpellProjectile } from "@lorahworld/common/Combat";
import { getExperienceForSkillLevel } from "@lorahworld/common/SkillTrees";

const server_config = ServerConfigLoader.load();

const logger: ILogger = {
  log: () => {},
  verbose: () => {},
  warn: console.warn,
  error: console.error,
};

/** A spawned fire mage holding a fire staff in slot 0, Ember Volley learned. */
function stateWithFireMage(uid: string): ILorahworldServerGameState {
  const builder = LorahworldServerGameStateBuilder.fromGameState({
    state: createDefaultGameState(DEFAULT_WORLD_ID),
    config: server_config,
    logger,
  });
  const join: WorldJoinRequest = {
    type: "join",
    uid,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: uid,
      name: "fire-mage",
      appearance: DefaultCharacterAppearance,
    },
  };
  builder.joinGame(join);
  builder.spawnPlayerImmediate(uid);
  const state = builder.exportState();
  state.player_positions[uid]!.position = [0, 0, 0];
  const slots = [...state.player_inventories[uid]!.slots];
  slots[0] = createInventoryItem("fire_staff", 1, 1);
  state.player_inventories[uid] = { slots };
  state.player_skills[uid] = {
    fire_magic: {
      experience: getExperienceForSkillLevel(4),
      ranks: { kindling: 1, ember_volley: 1 },
    },
  };
  return state;
}

function tick(
  state: ILorahworldServerGameState,
  inputs: Parameters<typeof gameTick>[0]["inputs"],
  broadcaster: ReturnType<typeof createNoOpGameTickStateBroadcaster>,
): ILorahworldServerGameState {
  const result = gameTick({
    state,
    inputs,
    server_config,
    world_id: DEFAULT_WORLD_ID,
    world_time_epoch_ms: Date.now(),
    broadcaster,
    logger,
  });
  expect(isValidGameState(result.state)).toBeTrue();
  return result.state;
}

describe("Game tick weapon abilities", () => {
  test("binding a learned spell sends the owner their staff, and the staff then casts it", () => {
    const uid = crypto.randomUUID();
    let state = stateWithFireMage(uid);

    const inventories: { event: AnnounceInventoryUpdatedEvent; to_uid: string }[] = [];
    state = tick(
      state,
      [
        {
          type: "setItemAbility",
          uid,
          inventory_slot: 0,
          ability_slot: 0,
          skill_id: "ember_volley",
          timestamp: Date.now(),
        },
      ],
      createNoOpGameTickStateBroadcaster({
        inventoryUpdated: (event, to_uid) => inventories.push({ event, to_uid }),
      }),
    );
    expect(inventories.map((entry) => entry.to_uid)).toEqual([uid]);
    expect(inventories[0]!.event.slots[0]!.abilities).toEqual(["ember_volley"]);

    const projectiles: AnnounceProjectileSpawnedEvent[] = [];
    state = tick(
      state,
      [
        {
          type: "castSpell",
          uid,
          spell_id: "ember_volley",
          inventory_slot: 0,
          yaw: 0,
          pitch: 0.1,
          timestamp: Date.now(),
        },
      ],
      createNoOpGameTickStateBroadcaster({
        projectileSpawned: (event) => projectiles.push(event),
      }),
    );
    const volley = getSpellProjectile(getSpellDefinition("ember_volley"))!;
    expect(projectiles).toHaveLength(volley.count!);
    // Embers are drawn small: the scale rides on the wire
    for (const ember of projectiles) {
      expect(ember.projectile_type_id).toBe("fireball");
      expect(ember.scale).toBe(volley.scale!);
    }
  });

  test("a staff's own spell announces no scale", () => {
    const uid = crypto.randomUUID();
    const projectiles: AnnounceProjectileSpawnedEvent[] = [];
    tick(
      stateWithFireMage(uid),
      [
        {
          type: "castSpell",
          uid,
          spell_id: "fireball",
          inventory_slot: 0,
          yaw: 0,
          pitch: 0.1,
          timestamp: Date.now(),
        },
      ],
      createNoOpGameTickStateBroadcaster({
        projectileSpawned: (event) => projectiles.push(event),
      }),
    );
    expect(projectiles).toHaveLength(1);
    expect(projectiles[0]!.scale).toBeUndefined();
  });
});
