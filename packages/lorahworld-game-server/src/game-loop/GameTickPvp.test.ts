import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder, {
  createDefaultGameState,
  type ILorahworldServerGameState,
  isValidGameState,
} from "@lorahworld/common/GameState";
import gameTick from "./game-tick";
import ServerConfigLoader from "@/tests/test-config";
import type { ILogger } from "@lorahworld/common/ILogger";
import { DEFAULT_WORLD_ID, type PvpSetting } from "@lorahworld/common/WorldDefinition";
import createNoOpGameTickStateBroadcaster from "@/tests/NoOpGameTickStateBroadcaster";
import type { WorldJoinRequest } from "@lorahworld/common/SocketEvents";
import { DefaultCharacterAppearance } from "@lorahworld/common/player";
import type { TGameTickInput } from "./TGameTickInput";

const server_config = ServerConfigLoader.load();

const logger: ILogger = {
  log: () => {},
  verbose: () => {},
  warn: console.warn,
  error: console.error,
};

const ATTACKER = "33333333-3333-4333-8333-333333333333";
const VICTIM = "44444444-4444-4444-8444-444444444444";

function joinRequestFor(uid: string, name: string): WorldJoinRequest {
  return {
    type: "join",
    uid,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: uid,
      name,
      appearance: DefaultCharacterAppearance,
    },
  };
}

function tick(
  state: ILorahworldServerGameState,
  inputs: readonly TGameTickInput[] = [],
): ILorahworldServerGameState {
  const result = gameTick({
    state,
    inputs,
    server_config,
    world_id: DEFAULT_WORLD_ID,
    world_time_epoch_ms: Date.now(),
    broadcaster: createNoOpGameTickStateBroadcaster(),
    logger,
  });
  expect(isValidGameState(result.state)).toBeTrue();
  return result.state;
}

/** A world with the given PvP setting and two living players, the victim right in front of the attacker. */
function stateWithTwoPlayers(pvp: PvpSetting): ILorahworldServerGameState {
  const builder = LorahworldServerGameStateBuilder.fromGameState({
    state: createDefaultGameState(DEFAULT_WORLD_ID, { pvp }),
    config: server_config,
    logger,
  });
  builder.joinGame(joinRequestFor(ATTACKER, "attacker"));
  builder.joinGame(joinRequestFor(VICTIM, "victim"));
  builder.spawnPlayerImmediate(ATTACKER);
  builder.spawnPlayerImmediate(VICTIM);
  // Let the immediate spawns settle before anyone swings
  const state = tick(builder.exportState());
  state.player_positions[ATTACKER]!.position = [0, 0, 0];
  state.player_positions[VICTIM]!.position = [0, 0, 1.5];
  return state;
}

const swing: TGameTickInput = { type: "meleeAttack", uid: ATTACKER, yaw: 0, timestamp: 1 };

describe("Game tick PvP setting", () => {
  test("with PvP enabled a swing wounds the other player", () => {
    const state = tick(stateWithTwoPlayers("enabled"), [swing]);
    expect(state.player_states[VICTIM]!.health).toBeLessThan(server_config.max_health);
  });

  test("an admin setPvp input disables it that same tick, before the swing lands", () => {
    const state = tick(stateWithTwoPlayers("enabled"), [
      { type: "setPvp", pvp: "disabled" },
      swing,
    ]);
    expect(state.pvp).toBe("disabled");
    expect(state.player_states[VICTIM]!.health).toBe(server_config.max_health);
  });

  test("a setPlayerParty input puts both in one party that same tick, and the swing passes over", () => {
    const party_id = "55555555-5555-4555-8555-555555555555";
    const state = tick(stateWithTwoPlayers("enabled"), [
      { type: "setPlayerParty", uid: ATTACKER, party_id },
      { type: "setPlayerParty", uid: VICTIM, party_id },
      swing,
    ]);
    expect(state.player_parties).toEqual({ [ATTACKER]: party_id, [VICTIM]: party_id });
    expect(state.player_states[VICTIM]!.health).toBe(server_config.max_health);
  });

  test("taken out of the party by a setPlayerParty input, the victim is fair game again", () => {
    const party_id = "55555555-5555-4555-8555-555555555555";
    const partied = tick(stateWithTwoPlayers("enabled"), [
      { type: "setPlayerParty", uid: ATTACKER, party_id },
      { type: "setPlayerParty", uid: VICTIM, party_id },
    ]);
    const state = tick(partied, [{ type: "setPlayerParty", uid: VICTIM, party_id: null }, swing]);
    expect(state.player_parties).toEqual({ [ATTACKER]: party_id });
    expect(state.player_states[VICTIM]!.health).toBeLessThan(server_config.max_health);
  });
});
