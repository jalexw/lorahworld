// Parties.test.ts
//
// Parties in a world (see simulation/parties.ts): the join and the
// setPlayerParty command say which party each player is in, the leave
// forgets it; where PvP is on, party members' swings pass over each other
// and their fireballs fly through each other — strangers are still fair
// game —; and a kill counts toward the quests of the killer's party members
// standing near, not of those far off or of strangers.

import { describe, expect, test } from "bun:test";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import { giveSpellFoci, spellFocusSlot } from "@/tests/giveSpellFoci";
import { DefaultCharacterAppearance } from "@/player";
import { getProjectileImpactAmount } from "@/Combat/ServerProjectileState";
import { getMobTypeDefinition } from "@/Combat/MobType";
import { getSpellDefinition, getSpellProjectile } from "@/Combat/Spell";
import { MELEE_ATTACK_DAMAGE } from "@/Combat/combat-constants";
import { EMPTY_QUEST_LOG } from "@/Quests/QuestLog";
import { withQuestStarted } from "@/Quests/quest-log-changes";
import { PARTY_SHARE_RADIUS } from "@/Parties";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import type { ILorahworldServerGameState } from "./game-state-schema";
import isValidGameState from "./is-valid-game-state";
import { isAdminWorldCommand, type ISetPlayerPartyCommand } from "./admin-world-commands";
import { canSourceHarmPlayer } from "./simulation/apply-set-pvp";
import { damageMob } from "./simulation/apply-damage";
import { createSpawnedMob } from "./simulation/create-spawned-mob";
import { playerQuestLog, setPlayerQuestLog } from "./simulation/quests/player-quests";
import {
  arePlayersInSameParty,
  getPlayerPartyId,
  listPartyMembersNear,
} from "./simulation/parties";

const config = MockServerConfig;
const LEADER = "11111111-1111-4111-8111-111111111111";
const FRIEND = "22222222-2222-4222-8222-222222222222";
const STRANGER = "33333333-3333-4333-8333-333333333333";
const PARTY = "44444444-4444-4444-8444-444444444444";
const OTHER_PARTY = "55555555-5555-4555-8555-555555555555";

const setParty = (uid: string, party_id: string | null): ISetPlayerPartyCommand => ({
  type: "setPlayerParty",
  uid,
  party_id,
});

/** A builder whose combat helpers a test can reach. */
class PartyTestBuilder extends LorahworldServerGameStateBuilder {
  public static wrap(state: ILorahworldServerGameState): PartyTestBuilder {
    return new PartyTestBuilder({ state, config, logger });
  }
  public combatOpts() {
    return this.combatSimulationOpts();
  }
}

/**
 * The leader at the origin facing +z, the friend (in their party) and the
 * stranger (in none) wherever the test stands them. PvP on.
 */
function threePlayers(): { builder: PartyTestBuilder; state: ILorahworldServerGameState } {
  const base = LorahworldServerGameStateBuilder.defaultGameStateBuilder({
    world_id: "example",
    config,
    logger,
  });
  const builder = PartyTestBuilder.wrap(base.exportState());
  const join = (uid: string, name: string, party_id?: string): void => {
    builder.joinGame({
      type: "join",
      uid,
      character: {
        character_id: crypto.randomUUID(),
        owner_uid: uid,
        name,
        appearance: DefaultCharacterAppearance,
      },
      ...(party_id ? { party_id } : {}),
    });
    builder.spawnPlayerImmediate(uid);
    giveSpellFoci(builder.exportState(), uid);
  };
  join(LEADER, "Leader", PARTY);
  join(FRIEND, "Friend", PARTY);
  join(STRANGER, "Stranger");
  const state = builder.exportState();
  state.pvp = "enabled";
  state.player_positions[LEADER]!.position = [0, 0, 0];
  state.player_positions[FRIEND]!.position = [0, 0, 1.5];
  state.player_positions[STRANGER]!.position = [0.6, 0, 1.5];
  return { builder, state };
}

function fireballImpact(): number {
  const projectile = getSpellProjectile(getSpellDefinition("fireball"));
  if (!projectile) {
    throw new Error("the fireball launches no projectile");
  }
  return getProjectileImpactAmount(projectile.impact);
}

describe("which party a player is in", () => {
  test("the join says, the command changes it, the leave forgets it", () => {
    const { builder, state } = threePlayers();
    expect(getPlayerPartyId(state, LEADER)).toBe(PARTY);
    expect(getPlayerPartyId(state, STRANGER)).toBeNull();
    expect(arePlayersInSameParty(state, LEADER, FRIEND)).toBeTrue();
    expect(arePlayersInSameParty(state, LEADER, STRANGER)).toBeFalse();
    expect(arePlayersInSameParty(state, LEADER, LEADER)).toBeFalse();
    expect(isValidGameState(state)).toBeTrue();

    expect(builder.applySetPlayerParty(setParty(STRANGER, OTHER_PARTY))).toBeTrue();
    expect(getPlayerPartyId(state, STRANGER)).toBe(OTHER_PARTY);
    expect(arePlayersInSameParty(state, LEADER, STRANGER)).toBeFalse();
    // Saying it again changes nothing
    expect(builder.applySetPlayerParty(setParty(STRANGER, OTHER_PARTY))).toBeFalse();

    expect(builder.applySetPlayerParty(setParty(FRIEND, null))).toBeTrue();
    expect(arePlayersInSameParty(state, LEADER, FRIEND)).toBeFalse();

    builder.leaveGame(LEADER);
    expect(getPlayerPartyId(state, LEADER)).toBeNull();
    expect(isValidGameState(state)).toBeTrue();
  });

  test("a player no longer in the world takes no party", () => {
    const { builder, state } = threePlayers();
    builder.leaveGame(STRANGER);
    expect(builder.applySetPlayerParty(setParty(STRANGER, PARTY))).toBeFalse();
    expect(getPlayerPartyId(state, STRANGER)).toBeNull();
  });

  test("setPlayerParty rides the world command queue", () => {
    expect(isAdminWorldCommand(setParty(LEADER, PARTY))).toBeTrue();
  });
});

describe("party members spare each other where PvP is on", () => {
  test("only a party member's blows are held back", () => {
    const { state } = threePlayers();
    expect(canSourceHarmPlayer(state, { kind: "player", uid: LEADER }, FRIEND)).toBeFalse();
    expect(canSourceHarmPlayer(state, { kind: "player", uid: LEADER }, STRANGER)).toBeTrue();
    expect(canSourceHarmPlayer(state, { kind: "mob", mob_id: "m" }, FRIEND)).toBeTrue();
    expect(canSourceHarmPlayer(state, { kind: "player", uid: FRIEND }, FRIEND)).toBeTrue();
  });

  test("a swing passes over the party member and wounds the stranger beside them", () => {
    const { builder, state } = threePlayers();
    builder.applyMeleeAttack({ type: "meleeAttack", uid: LEADER, yaw: 0, timestamp: 1 });
    expect(state.player_states[FRIEND]!.health).toBe(config.max_health);
    expect(state.player_states[STRANGER]!.health).toBe(config.max_health - MELEE_ATTACK_DAMAGE);
  });

  test("a fireball flies through the party member to the stranger behind them", () => {
    const { builder, state } = threePlayers();
    state.player_positions[FRIEND]!.position = [0, 0, 3];
    state.player_positions[STRANGER]!.position = [0, 0, 6];
    builder.applyCastSpell({
      type: "castSpell",
      uid: LEADER,
      spell_id: "fireball",
      inventory_slot: spellFocusSlot("fireball"),
      yaw: 0,
      pitch: 0,
      timestamp: 1,
    });
    for (let tick = 0; tick < config.tickrate * 2; tick++) {
      builder.updateProjectiles();
    }
    expect(state.player_states[FRIEND]!.health).toBe(config.max_health);
    expect(state.player_states[STRANGER]!.health).toBe(config.max_health - fireballImpact());
  });
});

describe("kills shared with the party", () => {
  function slayGoblin(builder: PartyTestBuilder, killer: string): void {
    const state = builder.exportState();
    const mob = createSpawnedMob({
      definition: getMobTypeDefinition("goblin"),
      position: [20, 0, 20],
      facing_yaw: 0,
      server_tick: state.server_tick,
    });
    state.mobs[mob.mob_id] = mob;
    damageMob(builder.combatOpts(), mob.mob_id, 10_000, { kind: "player", uid: killer });
  }

  const progress = (state: ILorahworldServerGameState, uid: string): number =>
    playerQuestLog(state, uid).active.find((entry) => entry.quest_id === "goblin_raiders")?.progress ?? -1;

  test("count for the killer's party members near them, not those far off or strangers", () => {
    const { builder, state } = threePlayers();
    for (const uid of [LEADER, FRIEND, STRANGER]) {
      setPlayerQuestLog(state, uid, withQuestStarted(EMPTY_QUEST_LOG, "goblin_raiders"));
    }
    slayGoblin(builder, LEADER);
    expect(progress(state, LEADER)).toBe(1);
    expect(progress(state, FRIEND)).toBe(1);
    expect(progress(state, STRANGER)).toBe(0);

    // The friend's kill counts for the leader too, but not once they are
    // further apart than the party shares over
    slayGoblin(builder, FRIEND);
    expect(progress(state, LEADER)).toBe(2);
    state.player_positions[FRIEND]!.position = [0, 0, PARTY_SHARE_RADIUS + 1];
    expect(listPartyMembersNear(state, FRIEND, state.users)).toEqual([]);
    slayGoblin(builder, FRIEND);
    expect(progress(state, FRIEND)).toBe(3);
    expect(progress(state, LEADER)).toBe(2);
  });
});
