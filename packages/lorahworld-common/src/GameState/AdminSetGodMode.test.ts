import { describe, expect, it } from "bun:test";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import type { WorldJoinRequest } from "@/SocketEvents/JoinGameRequest";
import { DefaultCharacterAppearance } from "@/player";
import { getMobTypeDefinition } from "@/Combat/MobType";
import { createSpawnedMob } from "./simulation/create-spawned-mob";
import { isPlayerInGodMode } from "./simulation/apply-admin-set-god-mode";
import { isAdminPlayerCommand, type ISetGodModeCommand } from "./admin-player-commands";
import { isValidGameState } from "./is-valid-game-state";

const UID = "11111111-1111-4111-8111-111111111111";
const STRANGER_UID = "22222222-2222-4222-8222-222222222222";

const godMode = (enabled: boolean, uid: string = UID): ISetGodModeCommand => ({
  type: "setGodMode",
  request_id: `god-${enabled}`,
  uid,
  enabled,
});

function joined(extra: Partial<WorldJoinRequest> = {}): LorahworldServerGameStateBuilder {
  const builder = LorahworldServerGameStateBuilder.fromGameState({
    state: LorahworldServerGameStateBuilder.defaultGameState("example"),
    config: MockServerConfig,
    logger,
  });
  builder.joinGame({
    type: "join",
    uid: UID,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: UID,
      name: "Immortal",
      appearance: DefaultCharacterAppearance,
    },
    ...extra,
  });
  builder.spawnPlayerImmediate(UID);
  return builder;
}

/** A goblin at the player's side, swinging at them for `seconds`; the player's health after. */
function beaten(builder: LorahworldServerGameStateBuilder, seconds: number): number {
  const state = builder.exportState();
  const [x, y, z] = state.player_positions[UID]!.position;
  const goblin = createSpawnedMob({
    definition: getMobTypeDefinition("goblin"),
    position: [x + 1, y, z],
    facing_yaw: 0,
    server_tick: state.server_tick,
  });
  state.mobs[goblin.mob_id] = goblin;
  for (let tick = 0; tick < seconds * MockServerConfig.tickrate; tick++) {
    builder.updateMobs();
    state.server_tick += 1;
  }
  return state.player_states[UID]!.health;
}

describe("god mode", () => {
  it("is an admin player command", () => {
    expect(isAdminPlayerCommand(godMode(true))).toBeTrue();
  });

  it("takes nothing off a player in it, and lets them be hurt again once off", () => {
    const builder = joined();
    const state = builder.exportState();
    const full: number = state.player_states[UID]!.health;
    builder.applySetGodMode(godMode(true));
    expect(builder.drainAdminPlayerCommandResults()).toEqual([
      { request_id: "god-true", ok: true, type: "setGodMode", uid: UID, enabled: true },
    ]);
    expect(beaten(builder, 3)).toBe(full);
    expect(isValidGameState(builder.exportState())).toBeTrue();

    builder.applySetGodMode(godMode(false));
    expect(builder.drainAdminPlayerCommandResults()[0]).toMatchObject({ ok: true, enabled: false });
    expect(beaten(builder, 3)).toBeLessThan(full);
  });

  it("comes with a player who joins in it, and goes when they leave", () => {
    const builder = joined({ god_mode: true });
    expect(isPlayerInGodMode(builder.exportState(), UID)).toBeTrue();
    expect(beaten(builder, 3)).toBe(builder.exportState().player_states[UID]!.max_health);
    builder.leaveGame(UID);
    expect(isPlayerInGodMode(builder.exportState(), UID)).toBeFalse();
  });

  it("refuses a player who is not in the world", () => {
    const builder = joined();
    builder.applySetGodMode(godMode(true, STRANGER_UID));
    expect(builder.drainAdminPlayerCommandResults()).toEqual([
      { request_id: "god-true", ok: false, code: "not_in_world" },
    ]);
    expect(isPlayerInGodMode(builder.exportState(), STRANGER_UID)).toBeFalse();
  });
});
