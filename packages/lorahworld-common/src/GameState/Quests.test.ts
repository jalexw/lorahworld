import { describe, expect, test } from "bun:test";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import { DUNGEON_TEST_PLAYER, flatOverworldBuilder, joinRequestFor } from "@/tests/dungeon-test-world";
import { standBesideNpc, talkThrough } from "@/tests/npc-dialog-helpers";
import { addItemToInventory, countItemsOfType } from "@/Inventory/inventory-slots";
import { getMobTypeDefinition } from "@/Combat/MobType";
import { getSkillTreeProgress } from "@/SkillTrees/SkillTreeProgress";
import { getQuestDefinition } from "@/Quests/registry";
import type { NpcTypeId } from "@/Npcs/NpcTypeId";
import type { MobTypeId } from "@/Combat/MobTypeDefinition";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import type { ILorahworldServerGameState } from "./game-state-schema";
import { damageMob } from "./simulation/apply-damage";
import { createSpawnedMob } from "./simulation/create-spawned-mob";
import { snapshotPlayerState, restoreJoinRecords } from "./player-persistence";
import { playerQuestLog } from "./simulation/quests/player-quests";
import { creditPlayersQuestDungeonClear } from "./simulation/quests/quest-credit";

const UID = DUNGEON_TEST_PLAYER;

/** A builder whose combat helpers a test can reach. */
class QuestTestBuilder extends LorahworldServerGameStateBuilder {
  public static wrap(state: ILorahworldServerGameState): QuestTestBuilder {
    return new QuestTestBuilder({ state, config: MockServerConfig, logger });
  }
  public combatOpts() {
    return this.combatSimulationOpts();
  }
}

/** An overworld with the player in it and a villager of each kind standing near. */
function villageBuilder(): QuestTestBuilder {
  const state = flatOverworldBuilder().exportState();
  const people: NpcTypeId[] = ["village_elder", "village_hunter", "village_farmer", "village_innkeeper", "watch_captain"];
  state.npcs = Object.fromEntries(
    people.map((npc_type_id, index) => [
      npc_type_id,
      { npc_id: npc_type_id, npc_type_id, position: [index * 3, 0, 5], facing_yaw: 0 },
    ]),
  );
  return QuestTestBuilder.wrap(state);
}

function slay(builder: QuestTestBuilder, mob_type_id: MobTypeId, uid: string = UID): void {
  const state = builder.exportState();
  const mob = createSpawnedMob({
    definition: getMobTypeDefinition(mob_type_id),
    position: [20, 0, 20],
    facing_yaw: 0,
    server_tick: state.server_tick,
  });
  state.mobs[mob.mob_id] = mob;
  damageMob(builder.combatOpts(), mob.mob_id, 10_000, { kind: "player", uid });
}

function give(builder: QuestTestBuilder, item: Parameters<typeof addItemToInventory>[1], quantity: number): void {
  const inventory = builder.exportState().player_inventories[UID]!;
  inventory.slots = addItemToInventory(inventory.slots, item, quantity).slots;
}

function carried(builder: QuestTestBuilder, item: Parameters<typeof countItemsOfType>[1]): number {
  return countItemsOfType(builder.exportState().player_inventories[UID]!.slots, item);
}

describe("a slaying quest", () => {
  test("is taken on from its giver, counts its kills, and pays out when handed in", () => {
    const builder = villageBuilder();
    standBesideNpc(builder, UID, "village_hunter");
    const offer = getQuestDefinition("slime_cull").dialog;
    talkThrough(builder, UID, "village_hunter", [offer.ask, "I'll do it."]);
    expect(playerQuestLog(builder.exportState(), UID).active).toEqual([{ quest_id: "slime_cull", progress: 0 }]);
    const taken = builder.drainQuestLog();
    expect(taken).toContainEqual({ kind: "questLogUpdated", uid: UID });
    expect(taken.some((entry) => entry.kind === "questMessage" && entry.message.startsWith("Quest accepted: Slime Trouble"))).toBe(true);

    // Only slimes count, and only the killer's
    slay(builder, "goblin");
    expect(playerQuestLog(builder.exportState(), UID).active[0]!.progress).toBe(0);
    for (let i = 0; i < 6; i++) {
      slay(builder, "slime");
    }
    expect(playerQuestLog(builder.exportState(), UID).active[0]!.progress).toBe(6);
    const counted = builder.drainQuestLog();
    expect(counted.some((entry) => entry.kind === "questMessage" && entry.message === "Slime Trouble: 3 / 6")).toBe(true);
    expect(counted.some((entry) => entry.kind === "questMessage" && entry.message.includes("Return to the Hunter"))).toBe(true);

    const arrows = carried(builder, "arrow");
    talkThrough(builder, UID, "village_hunter", [offer.turn_in, "Glad to help."]);
    const log = playerQuestLog(builder.exportState(), UID);
    expect(log).toEqual({ active: [], completed: ["slime_cull"] });
    expect(carried(builder, "arrow")).toBe(arrows + 16);
    expect(carried(builder, "roast_meat")).toBe(3);
    expect(getSkillTreeProgress(builder.exportState().player_skills[UID], "archery").experience).toBe(40);
    // ...and the next of the hunter's quests is on offer
    const next = talkThrough(builder, UID, "village_hunter");
    expect(next[0]!.node_id).toBe("greet");
  });

  test("can't be handed in before it is done, and can be given up", () => {
    const builder = villageBuilder();
    standBesideNpc(builder, UID, "watch_captain");
    const night = getQuestDefinition("night_watch").dialog;
    talkThrough(builder, UID, "watch_captain", [night.ask, "I'll do it."]);
    expect(() => talkThrough(builder, UID, "watch_captain", [night.turn_in])).toThrow();
    talkThrough(builder, UID, "watch_captain", ['About "The Night Watch"...', "I'd rather give it up."]);
    expect(playerQuestLog(builder.exportState(), UID)).toEqual({ active: [], completed: [] });
  });
});

describe("a gathering quest", () => {
  test("takes the items asked for when handed in, and is offered again if repeatable", () => {
    const builder = villageBuilder();
    standBesideNpc(builder, UID, "village_innkeeper");
    const fish = getQuestDefinition("fish_supper").dialog;
    talkThrough(builder, UID, "village_innkeeper", [fish.ask, "I'll do it."]);
    give(builder, "trout", 3);
    expect(() => talkThrough(builder, UID, "village_innkeeper", [fish.turn_in])).toThrow();
    give(builder, "perch", 4);
    talkThrough(builder, UID, "village_innkeeper", [fish.turn_in, "Glad to help."]);
    expect(carried(builder, "trout") + carried(builder, "perch")).toBe(2);
    expect(carried(builder, "mushroom_stew")).toBe(2);
    expect(playerQuestLog(builder.exportState(), UID).completed).toEqual(["fish_supper"]);
    // A standing order: on offer again
    talkThrough(builder, UID, "village_innkeeper", [fish.ask, "I'll do it."]);
    expect(playerQuestLog(builder.exportState(), UID).active).toEqual([{ quest_id: "fish_supper", progress: 0 }]);
  });
});

describe("a clearing quest", () => {
  test("counts a dungeon cleared with the player in it", () => {
    const builder = villageBuilder();
    standBesideNpc(builder, UID, "village_elder");
    const rift = getQuestDefinition("rift_breaker").dialog;
    talkThrough(builder, UID, "village_elder", [rift.ask, "I'll do it."]);
    builder.drainQuestLog();
    creditPlayersQuestDungeonClear(
      { state: builder.exportState(), logQuest: () => {} },
      [UID],
    );
    talkThrough(builder, UID, "village_elder", [rift.turn_in, "Glad to help."]);
    expect(playerQuestLog(builder.exportState(), UID).completed).toEqual(["rift_breaker"]);
    expect(carried(builder, "greater_healing_potion")).toBe(2);
  });
});

describe("a quest log", () => {
  test("goes with the character's snapshot and comes back on their next join", () => {
    const builder = villageBuilder();
    standBesideNpc(builder, UID, "village_hunter");
    talkThrough(builder, UID, "village_hunter", [getQuestDefinition("slime_cull").dialog.ask, "I'll do it."]);
    slay(builder, "slime");
    const snapshot = snapshotPlayerState(builder.exportState(), UID)!;
    expect(snapshot.state.quests).toEqual({ active: [{ quest_id: "slime_cull", progress: 1 }], completed: [] });
    const restored = restoreJoinRecords(snapshot.state, "overworld", {});
    expect(restored.quests).toEqual(snapshot.state.quests!);
    builder.leaveGame(UID);
    expect(builder.exportState().player_quests?.[UID]).toBeUndefined();
  });

  test("is told to the player as they join", () => {
    const builder = villageBuilder();
    builder.leaveGame(UID);
    builder.drainQuestLog();
    builder.joinGame(
      joinRequestFor(UID, {
        persisted_state: {
          ...snapshotPlayerState(villageBuilder().exportState(), UID)!.state,
          quests: { active: [{ quest_id: "night_watch", progress: 4 }], completed: ["slime_cull"] },
        },
      }),
    );
    expect(builder.drainQuestLog()).toContainEqual({ kind: "questLogUpdated", uid: UID });
    expect(playerQuestLog(builder.exportState(), UID)).toEqual({
      active: [{ quest_id: "night_watch", progress: 4 }],
      completed: ["slime_cull"],
    });
  });
});
