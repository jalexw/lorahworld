import { beforeEach, describe, expect, test } from "bun:test";
import { createDefaultPlayerStats } from "@lorahworld/common/PlayerStats";
import usePlayerStatesStore, {
  type PlayerStatesStoreItem,
} from "@/stores/usePlayerStatesStore";
import { isPlayerDead } from "./usePlayerAlive";

const UID = crypto.randomUUID();

function playerStateWithHealth(health: number): PlayerStatesStoreItem {
  return {
    server_tick: 1,
    health,
    max_health: 100,
    mana: 100,
    max_mana: 100,
    stats: createDefaultPlayerStats(),
    friction_multiplier: 1,
  };
}

describe("isPlayerDead", () => {
  beforeEach(() => {
    usePlayerStatesStore.setState({ player_states: {} });
  });

  test("a player with no state broadcast yet has not spawned, so is not dead", () => {
    expect(isPlayerDead(UID)).toBe(false);
  });

  test("a player at zero health is dead until the respawn restores it", () => {
    const store = usePlayerStatesStore.getState();
    store.setPlayerState(UID, playerStateWithHealth(0));
    expect(isPlayerDead(UID)).toBe(true);

    store.setPlayerState(UID, playerStateWithHealth(100));
    expect(isPlayerDead(UID)).toBe(false);
  });
});
