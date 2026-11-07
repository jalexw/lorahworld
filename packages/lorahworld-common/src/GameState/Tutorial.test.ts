import { describe, expect, test } from "bun:test";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import {
  TUTORIAL_TEST_EXIT_WORLD,
  TUTORIAL_TEST_PLAYER,
  placePlayer,
  tutorialAreaPosition,
  tutorialBuilder,
} from "@/tests/tutorial-test-world";
import { joinRequestFor } from "@/tests/dungeon-test-world";
import { secondsToTicks } from "@/Combat/combat-constants";
import { countItemsOfType, createEmptyInventorySlots } from "@/Inventory/inventory-slots";
import { getWorldBlock } from "@/Blocks/WorldBlockData";
import { dungeonGateFootprint } from "@/Dungeons/dungeon-gate";
import {
  VALLEY_AREAS as TUTORIAL_AREAS,
  tutorialCellFloorCentre,
  TUTORIAL_DUMMIES_TO_DEFEAT,
  TUTORIAL_KIT,
  getTutorialLayout,
  getTutorialStepDefinition,
  type TutorialStepId,
} from "@/Tutorial";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import type { ILorahworldServerGameState } from "./game-state-schema";
import { damageMob } from "./simulation/apply-damage";
import { detectPortalContacts } from "./simulation/detect-portal-contacts";
import { snapshotPlayerState } from "./player-persistence";
import {
  TUTORIAL_DUMMY_RESPAWN_SECONDS,
  TUTORIAL_RIFT_REMINDER_SECONDS,
  creditTutorialDefeat,
  describeTutorialRiftReminder,
  type TTutorialLogEntry,
} from "./simulation/tutorial";
import { flatOverworldBuilder } from "@/tests/dungeon-test-world";
import { standBesideNpc, talkThrough } from "@/tests/npc-dialog-helpers";

const layout = getTutorialLayout();
const UID = TUTORIAL_TEST_PLAYER;

/** A builder whose combat helpers a test can reach. */
class TutorialTestBuilder extends LorahworldServerGameStateBuilder {
  public static wrap(state: ILorahworldServerGameState): TutorialTestBuilder {
    return new TutorialTestBuilder({ state, config: MockServerConfig, logger });
  }
  public combatOpts() {
    return this.combatSimulationOpts();
  }
}

function dummies(state: ILorahworldServerGameState) {
  return Object.values(state.mobs).filter((mob) => mob.tutorial_spawn_id !== undefined);
}

/** Knock a dummy down with a killing blow from a player. */
function knockDown(builder: TutorialTestBuilder, uid: string = UID): void {
  const dummy = dummies(builder.exportState())[0]!;
  damageMob(builder.combatOpts(), dummy.mob_id, 1000, { kind: "player", uid });
}

function stepOf(state: ILorahworldServerGameState, uid: string = UID) {
  return state.tutorial!.progress[uid];
}

function onStep(builder: LorahworldServerGameStateBuilder, step_id: TutorialStepId): void {
  stepOf(builder.exportState())!.step_id = step_id;
}

function messages(entries: readonly TTutorialLogEntry[]): string[] {
  return entries.flatMap((entry) => (entry.kind === "tutorialMessage" ? [entry.message] : []));
}

describe("joining the tutorial", () => {
  test("starts a new character on the first step, in the glade", () => {
    const state = tutorialBuilder().exportState();
    expect(stepOf(state)).toEqual({ step_id: "wake", defeated: 0 });
    const position = state.player_positions[UID]!.position;
    const entry = layout.entry.map((cell) => tutorialCellFloorCentre(cell));
    expect(entry.some(([x, y, z]) => x === position[0] && y === position[1] && z === position[2])).toBe(true);
  });

  test("picks up the step a character left on", () => {
    const state = tutorialBuilder({
      join_request: {
        persisted_state: {
          inventory: { slots: createEmptyInventorySlots() },
          stats: tutorialBuilder({ join: false }).getPlayerStats(UID),
          equipment: null,
          skills: null,
          vitals: null,
          location: null,
          tutorial: { step_id: "fight", defeated: 2 },
        },
      },
    }).exportState();
    expect(stepOf(state)).toEqual({ step_id: "fight", defeated: 2 });
  });

  test("leaves with the character: their place is in the snapshot, and forgotten here", () => {
    const builder = tutorialBuilder();
    onStep(builder, "arm");
    expect(snapshotPlayerState(builder.exportState(), UID)?.state.tutorial).toEqual({
      step_id: "arm",
      defeated: 0,
    });
    builder.leaveGame(UID);
    expect(stepOf(builder.exportState())).toBeUndefined();
  });

  test("is the tutorial's alone: nowhere else keeps a place in it", () => {
    const builder = flatOverworldBuilder();
    builder.advanceTutorial();
    const state = builder.exportState();
    expect(state.tutorial).toBeUndefined();
    expect(builder.drainTutorialLog()).toEqual([]);
    expect(snapshotPlayerState(state, Object.keys(state.player_positions)[0]!)?.state).not.toHaveProperty("tutorial");
  });
});

/** Hear Wren out and promise to go to the Elder. */
const WREN_REPLIES = ["I'm fine. What should I do?", "I'll go to the Elder."];
/** Swear to the Elder to face the Demon King. */
const ELDER_REPLIES = ["What must I do?", "I will face the Demon King."];
/** Take Brannoc's gear. */
const BRANNOC_REPLIES = ["Enough. I need weapons.", "Take the gear."];
/** Take Ilsa's blessing. */
const ILSA_REPLIES = ["How do I find the Demon King?", "I'm ready.", "I will conquer the Demon King."];

function talkTo(builder: LorahworldServerGameStateBuilder, npc_id: string, replies: readonly string[]) {
  standBesideNpc(builder, UID, npc_id);
  return talkThrough(builder, UID, npc_id, replies);
}

describe("the tutorial's steps", () => {
  test("follow the story through the vale: Wren, the Elder, the terrace, Brannoc's armoury", () => {
    const builder = tutorialBuilder();
    const state = builder.exportState();
    builder.advanceTutorial();
    expect(stepOf(state)!.step_id).toBe("wake");
    expect(builder.drainTutorialLog()).toEqual([]);

    talkTo(builder, "wren", WREN_REPLIES);
    expect(stepOf(state)!.step_id).toBe("elder");
    expect(builder.drainTutorialLog()).toEqual([{ kind: "tutorialProgress", uid: UID }]);

    talkTo(builder, "elder_maren", ELDER_REPLIES);
    expect(stepOf(state)!.step_id).toBe("jump");
    expect(messages(builder.drainTutorialLog())).toEqual([getTutorialStepDefinition("elder").completion_message!]);

    placePlayer(state, UID, tutorialAreaPosition(TUTORIAL_AREAS.terrace));
    builder.advanceTutorial();
    expect(stepOf(state)!.step_id).toBe("arm");
    builder.drainTutorialLog();

    builder.drainInventoryLog();
    talkTo(builder, "captain_brannoc", BRANNOC_REPLIES);
    expect(stepOf(state)!.step_id).toBe("fight");
    expect(messages(builder.drainTutorialLog())).toEqual([getTutorialStepDefinition("arm").completion_message!]);
    // ...who hands the kit out
    const slots = state.player_inventories[UID]!.slots;
    for (const item of TUTORIAL_KIT) {
      expect(countItemsOfType(slots, item.item_type_id)).toBe(item.quantity);
    }
    expect(builder.drainInventoryLog()).toContainEqual({ kind: "inventoryUpdated", uid: UID });
  });

  test("never skip ahead of the player: no step past one that waits on a talk", () => {
    const builder = tutorialBuilder();
    const state = builder.exportState();
    // Up on the terrace without a word to anyone: still waking
    placePlayer(state, UID, tutorialAreaPosition(TUTORIAL_AREAS.terrace));
    builder.advanceTutorial();
    expect(stepOf(state)!.step_id).toBe("wake");
    // Brannoc arms nobody the Elder has not sent
    const brannoc = talkTo(builder, "captain_brannoc", []);
    expect(brannoc[0]!.node_id).toBe("not_yet");
    expect(stepOf(state)!.step_id).toBe("wake");
    expect(countItemsOfType(state.player_inventories[UID]!.slots, "iron_sword")).toBe(0);
  });

  test("let a player who walked past Wren swear to the Elder all the same", () => {
    const builder = tutorialBuilder();
    const state = builder.exportState();
    talkTo(builder, "elder_maren", ELDER_REPLIES);
    expect(stepOf(state)!.step_id).toBe("jump");
  });

  test("never let the yard be skipped: Ilsa's blessing waits on the dummies", () => {
    const builder = tutorialBuilder();
    const state = builder.exportState();
    onStep(builder, "fight");
    expect(talkTo(builder, "seer_ilsa", [])[0]!.node_id).toBe("not_yet");
    expect(stepOf(state)!.step_id).toBe("fight");
  });

  test("wait for a spectator to come down: flying over the course walks none of it, and they talk to nobody", () => {
    const builder = tutorialBuilder();
    const state = builder.exportState();
    onStep(builder, "jump");
    state.player_game_modes = { [UID]: "spectator" };
    placePlayer(state, UID, tutorialAreaPosition(TUTORIAL_AREAS.terrace));
    builder.advanceTutorial();
    expect(stepOf(state)!.step_id).toBe("jump");
    standBesideNpc(builder, UID, "captain_brannoc");
    builder.applyTalkToNpc({ type: "talkToNpc", uid: UID, npc_id: "captain_brannoc", timestamp: 0 });
    expect(builder.drainNpcLog()).toEqual([]);
    delete state.player_game_modes[UID];
    placePlayer(state, UID, tutorialAreaPosition(TUTORIAL_AREAS.terrace));
    builder.advanceTutorial();
    expect(stepOf(state)!.step_id).toBe("arm");
  });

  test("hand the kit out once, and top it up on asking again", () => {
    const builder = tutorialBuilder();
    const state = builder.exportState();
    onStep(builder, "arm");
    talkTo(builder, "captain_brannoc", BRANNOC_REPLIES);
    expect(stepOf(state)!.step_id).toBe("fight");
    talkTo(builder, "captain_brannoc", ["I need more gear.", "Take the gear."]);
    const slots = state.player_inventories[UID]!.slots;
    expect(countItemsOfType(slots, "iron_sword")).toBe(1);
    expect(countItemsOfType(slots, "arrow")).toBe(16);
    // Arrows shot away are made up
    const arrows = slots.findIndex((slot) => slot?.item_type_id === "arrow");
    slots[arrows] = { ...slots[arrows]!, quantity: 3 };
    talkTo(builder, "captain_brannoc", ["I need more gear.", "Take the gear."]);
    expect(countItemsOfType(state.player_inventories[UID]!.slots, "arrow")).toBe(16);
    expect(stepOf(state)!.step_id).toBe("fight");
  });

  test("count the dummies a player knocks down, and send them to the rift after enough", () => {
    const builder = TutorialTestBuilder.wrap(tutorialBuilder().exportState());
    const state = builder.exportState();
    onStep(builder, "fight");
    builder.advanceTutorial();
    for (let i = 0; i < TUTORIAL_DUMMIES_TO_DEFEAT; i++) {
      // A fresh dummy stands on the post again after a moment
      state.server_tick += secondsToTicks(TUTORIAL_DUMMY_RESPAWN_SECONDS, MockServerConfig.tickrate);
      builder.advanceTutorial();
      knockDown(builder);
      expect(builder.drainTutorialLog()).toContainEqual({ kind: "tutorialProgress", uid: UID });
    }
    expect(stepOf(state)!.defeated).toBe(TUTORIAL_DUMMIES_TO_DEFEAT);
    builder.advanceTutorial();
    expect(stepOf(state)).toEqual({ step_id: "seer", defeated: 0 });
    expect(messages(builder.drainTutorialLog())).toEqual([getTutorialStepDefinition("fight").completion_message!]);
    // ...where Ilsa's blessing opens the rift to them
    talkTo(builder, "seer_ilsa", ILSA_REPLIES);
    expect(stepOf(state)).toEqual({ step_id: "rift", defeated: 0 });
    expect(messages(builder.drainTutorialLog())).toEqual([getTutorialStepDefinition("seer").completion_message!]);
  });

  test("only count a dummy towards the step that asks for it", () => {
    const builder = TutorialTestBuilder.wrap(tutorialBuilder().exportState());
    builder.advanceTutorial();
    knockDown(builder);
    expect(stepOf(builder.exportState())!.defeated).toBe(0);
    expect(builder.drainTutorialLog()).toEqual([]);
    // ...and only a dummy, struck down by a player
    expect(
      creditTutorialDefeat(builder.exportState(), { mob_type_id: "slime" }, { kind: "player", uid: UID }),
    ).toBe(false);
  });
});

describe("the training dummies", () => {
  test("stand on every post once someone is in the vale, and stand still", () => {
    const empty = tutorialBuilder({ join: false });
    empty.advanceTutorial();
    expect(dummies(empty.exportState())).toHaveLength(0);

    const builder = tutorialBuilder();
    builder.advanceTutorial();
    const state = builder.exportState();
    expect(dummies(state)).toHaveLength(layout.dummies.length);
    for (const spawn of layout.dummies) {
      const dummy = dummies(state).find((mob) => mob.tutorial_spawn_id === spawn.spawn_id)!;
      expect(dummy.position).toEqual(tutorialCellFloorCentre(spawn.cell));
    }
    // However long they stand there (past every wander re-roll), and
    // however they are struck, they neither move nor turn
    const struck = TutorialTestBuilder.wrap(state);
    damageMob(struck.combatOpts(), dummies(state)[0]!.mob_id, 1, { kind: "player", uid: UID });
    for (let i = 0; i < 60 * MockServerConfig.tickrate; i += 20) {
      state.server_tick += 20;
      builder.updateMobs();
    }
    for (const spawn of layout.dummies) {
      const dummy = dummies(state).find((mob) => mob.tutorial_spawn_id === spawn.spawn_id)!;
      expect(dummy.position).toEqual(tutorialCellFloorCentre(spawn.cell));
      expect(dummy.facing_yaw).toBe(-Math.PI / 2);
    }
    // Posting again posts nobody twice
    builder.advanceTutorial();
    expect(dummies(state)).toHaveLength(layout.dummies.length);
  });

  test("come back on their post a moment after they are knocked down", () => {
    const builder = TutorialTestBuilder.wrap(tutorialBuilder().exportState());
    const state = builder.exportState();
    builder.advanceTutorial();
    knockDown(builder);
    builder.advanceTutorial();
    expect(dummies(state)).toHaveLength(layout.dummies.length - 1);
    state.server_tick += secondsToTicks(TUTORIAL_DUMMY_RESPAWN_SECONDS, MockServerConfig.tickrate) - 1;
    builder.advanceTutorial();
    expect(dummies(state)).toHaveLength(layout.dummies.length - 1);
    state.server_tick += 1;
    builder.advanceTutorial();
    expect(dummies(state)).toHaveLength(layout.dummies.length);
  });
});

describe("the rift out of the tutorial", () => {
  function riftPosition(): [number, number, number] {
    return tutorialCellFloorCentre(layout.rift.anchor);
  }

  test("stands on the plaza at the valley's end, leading to the default world", () => {
    const builder = tutorialBuilder();
    builder.advanceTutorial();
    const rift = getWorldBlock(builder.exportState().blocks, layout.rift.anchor);
    expect(rift?.block_type).toBe("DUNGEON_PORTAL");
    expect(rift?.portal_destination).toBe(TUTORIAL_TEST_EXIT_WORLD);
    const edits = builder.drainBlockEdits();
    expect(edits.length).toBeGreaterThan(0);
    // The world's own doing: never persisted
    expect(edits.every((edit) => edit.kind === "blockPlaced" && edit.ephemeral === true)).toBe(true);
    // ...spanning the road, so walking on east goes straight through it
    expect(layout.rift.axis).toBe("z");
    expect(dungeonGateFootprint(layout.rift).length).toBeGreaterThan(0);
  });

  test("only takes a player whose training is done, reminding the rest now and then", () => {
    const builder = tutorialBuilder();
    const state = builder.exportState();
    builder.advanceTutorial();
    placePlayer(state, UID, riftPosition());
    expect(detectPortalContacts(state)).toEqual([]);
    builder.drainTutorialLog();
    builder.advanceTutorial();
    expect(messages(builder.drainTutorialLog())).toEqual([
      describeTutorialRiftReminder(getTutorialStepDefinition("wake").title),
    ]);
    builder.advanceTutorial();
    expect(messages(builder.drainTutorialLog())).toEqual([]);
    state.server_tick += secondsToTicks(TUTORIAL_RIFT_REMINDER_SECONDS, MockServerConfig.tickrate);
    builder.advanceTutorial();
    expect(messages(builder.drainTutorialLog())).toHaveLength(1);

    onStep(builder, "rift");
    expect(detectPortalContacts(state)).toEqual([
      { uid: UID, destination_world_id: TUTORIAL_TEST_EXIT_WORLD },
    ]);
  });

  test("leaves a second trainee to their own pace", () => {
    const builder = tutorialBuilder();
    const other = "33333333-3333-4333-8333-333333333333";
    builder.joinGame(joinRequestFor(other));
    builder.spawnPlayerImmediate(other);
    const state = builder.exportState();
    builder.advanceTutorial();
    onStep(builder, "rift");
    placePlayer(state, UID, riftPosition());
    placePlayer(state, other, riftPosition());
    expect(detectPortalContacts(state).map((contact) => contact.uid)).toEqual([UID]);
    expect(stepOf(state, other)!.step_id).toBe("wake");
  });
});
