// The new magic through a whole game tick: a buff or a strike is announced
// with spellEffectPlayed, and the status effects it lays ride on the
// per-tick player and mob state broadcasts — each matching its wire schema.

import { describe, expect, test } from "bun:test";
import { z } from "zod";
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
import {
  createAnnounceMobStateEventSchema,
  createAnnounceSpellEffectPlayedEventSchema,
  type AnnounceMobStateEvent,
  type AnnounceSpellEffectPlayedEvent,
  type WorldJoinRequest,
} from "@lorahworld/common/SocketEvents";
import {
  createPlayerStateUpdatedEventSchema,
  DefaultCharacterAppearance,
  type PlayerStateUpdatedEvent,
} from "@lorahworld/common/player";
import { createInventoryItem, type ItemTypeId } from "@lorahworld/common/Inventory";
import type { SpellId } from "@lorahworld/common/Combat";

const server_config = ServerConfigLoader.load();

const logger: ILogger = {
  log: () => {},
  verbose: () => {},
  warn: console.warn,
  error: console.error,
};

function stateWithCaster(uid: string, focus: ItemTypeId): ILorahworldServerGameState {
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
      name: "magic-tester",
      appearance: DefaultCharacterAppearance,
    },
  };
  builder.joinGame(join);
  builder.spawnPlayerImmediate(uid);
  const state = builder.exportState();
  state.player_positions[uid]!.position = [0, 0, 0];
  const slots = [...state.player_inventories[uid]!.slots];
  slots[0] = createInventoryItem(focus, Date.now());
  state.player_inventories[uid] = { slots };
  return state;
}

function castTick(
  state: ILorahworldServerGameState,
  uid: string,
  spell_id: SpellId,
) {
  const effects: AnnounceSpellEffectPlayedEvent[] = [];
  const players: PlayerStateUpdatedEvent[] = [];
  const mobs: AnnounceMobStateEvent[] = [];
  const result = gameTick({
    state,
    inputs: [
      { type: "castSpell", uid, spell_id, inventory_slot: 0, yaw: 0, pitch: 0, timestamp: Date.now() },
    ],
    server_config,
    world_id: DEFAULT_WORLD_ID,
    world_time_epoch_ms: Date.now(),
    broadcaster: createNoOpGameTickStateBroadcaster({
      spellEffectPlayed: (e) => effects.push(e),
      playerStateUpdated: (e) => players.push(e),
      mobStateUpdated: (e) => mobs.push(e),
    }),
    logger,
  });
  return { result, effects, players, mobs };
}

describe("game tick: magic", () => {
  test("Defensive Magic is announced, and its barrier rides on the caster's state", () => {
    const uid = crypto.randomUUID();
    const state = stateWithCaster(uid, "mage_wand");
    const { result, effects, players } = castTick(state, uid, "defensive_magic");
    expect(isValidGameState(result.state)).toBeTrue();
    expect(effects).toHaveLength(1);
    expect(effects[0]).toMatchObject({
      spell_id: "defensive_magic",
      caster: { kind: "player", uid },
      radius: 0,
      targets: [{ kind: "player", uid }],
    });
    expect(createAnnounceSpellEffectPlayedEventSchema(z).safeParse(effects[0]).success).toBeTrue();
    const mine = players.find((e) => e.uid === uid)!;
    expect(mine.status_effects).toEqual([
      expect.objectContaining({ effect_id: "barrier", magnitude: 40 }),
    ]);
    expect(createPlayerStateUpdatedEventSchema(z).safeParse(mine).success).toBeTrue();
  });

  test("a Frost Nova is announced at the caster, and the mobs it chills say so", () => {
    const uid = crypto.randomUUID();
    const state = stateWithCaster(uid, "frost_wand");
    const mob_id = crypto.randomUUID();
    state.mobs[mob_id] = {
      mob_id,
      mob_type_id: "slime",
      position: [2, 0, 0],
      velocity: [0, 0, 0],
      health: 500,
      facing_yaw: 0,
      wander_yaw: 0,
      next_wander_tick: Number.MAX_SAFE_INTEGER,
    };
    const { effects, mobs } = castTick(state, uid, "frost_nova");
    expect(effects).toHaveLength(1);
    expect(effects[0]!.targets).toEqual([{ kind: "mob", mob_id }]);
    const slime = mobs.find((e) => e.mob_id === mob_id)!;
    expect(slime.status_effects).toEqual(["chilled"]);
    expect(createAnnounceMobStateEventSchema(z).safeParse(slime).success).toBeTrue();
  });
});
