import { describe, expect, test } from "bun:test";
import { TUTORIAL_TEST_PLAYER, tutorialBuilder } from "@/tests/tutorial-test-world";
import { flatOverworldBuilder } from "@/tests/dungeon-test-world";
import { standBesideNpc, talkThrough } from "@/tests/npc-dialog-helpers";
import { countItemsOfType } from "@/Inventory/inventory-slots";
import { NPC_TALK_REACH, getDialogNode, getNpcTypeDefinition } from "@/Npcs";

const UID = TUTORIAL_TEST_PLAYER;

describe("talking to an NPC", () => {
  test("begins at the node that fits the player, offering the replies they may pick", () => {
    const builder = tutorialBuilder();
    standBesideNpc(builder, UID, "wren");
    const log = talkThrough(builder, UID, "wren");
    const greet = getDialogNode(getNpcTypeDefinition("wren").dialog, "greet")!;
    expect(log).toEqual([
      {
        kind: "npcDialog",
        uid: UID,
        npc_id: "wren",
        node_id: "greet",
        choices: greet.choices.map((_, index) => index),
      },
    ]);
    expect(builder.exportState().npc_conversations?.[UID]).toEqual({ npc_id: "wren", node_id: "greet" });
  });

  test("walks the tree reply by reply, and ends where a reply ends it", () => {
    const builder = tutorialBuilder();
    standBesideNpc(builder, UID, "pip");
    const log = talkThrough(builder, UID, "pip", ["A little scary.", "Taller, I bet.", "Good plan."]);
    expect(log.map((entry) => entry.node_id)).toEqual(["greet", "demon_king", "brave", null]);
    expect(builder.exportState().npc_conversations?.[UID]).toBeUndefined();
  });

  test("is not heard out of earshot, by the dead, or of an NPC who is not there", () => {
    const builder = tutorialBuilder();
    const state = builder.exportState();
    const npc = state.npcs!.wren!;
    state.player_positions[UID]!.position = [npc.position[0] + NPC_TALK_REACH + 1, npc.position[1], npc.position[2]];
    builder.applyTalkToNpc({ type: "talkToNpc", uid: UID, npc_id: "wren", timestamp: 0 });
    builder.applyTalkToNpc({ type: "talkToNpc", uid: UID, npc_id: "nobody", timestamp: 0 });
    standBesideNpc(builder, UID, "wren");
    state.player_states[UID]!.health = 0;
    builder.applyTalkToNpc({ type: "talkToNpc", uid: UID, npc_id: "wren", timestamp: 0 });
    expect(builder.drainNpcLog()).toEqual([]);
  });

  test("takes a reply only to the node shown, and only one offered", () => {
    const builder = tutorialBuilder();
    standBesideNpc(builder, UID, "beekeeper_tobin");
    talkThrough(builder, UID, "beekeeper_tobin");
    // Another node's reply
    builder.applyChooseDialogOption({
      type: "chooseDialogOption",
      uid: UID,
      npc_id: "beekeeper_tobin",
      node_id: "bees",
      choice: 0,
      timestamp: 0,
    });
    // A reply that is not there
    builder.applyChooseDialogOption({
      type: "chooseDialogOption",
      uid: UID,
      npc_id: "beekeeper_tobin",
      node_id: "greet",
      choice: 5,
      timestamp: 0,
    });
    expect(builder.drainNpcLog()).toEqual([]);
    expect(builder.exportState().npc_conversations?.[UID]?.node_id).toBe("greet");
  });

  test("ends the talk when a reply comes from out of earshot", () => {
    const builder = tutorialBuilder();
    const state = builder.exportState();
    standBesideNpc(builder, UID, "pip");
    talkThrough(builder, UID, "pip");
    state.player_positions[UID]!.position = [0, 0, 0];
    builder.applyChooseDialogOption({ type: "chooseDialogOption", uid: UID, npc_id: "pip", node_id: "greet", choice: 0, timestamp: 0 });
    expect(builder.drainNpcLog()).toEqual([{ kind: "npcDialog", uid: UID, npc_id: "pip", node_id: null, choices: [] }]);
    expect(state.npc_conversations?.[UID]).toBeUndefined();
  });

  test("hands over what a reply gives, once: the offer is gone while it is carried", () => {
    const builder = tutorialBuilder();
    const state = builder.exportState();
    standBesideNpc(builder, UID, "beekeeper_tobin");
    builder.drainInventoryLog();
    talkThrough(builder, UID, "beekeeper_tobin", ["Could I have some honey?", "Thank you!"]);
    expect(countItemsOfType(state.player_inventories[UID]!.slots, "honey")).toBe(2);
    expect(builder.drainInventoryLog()).toContainEqual({ kind: "inventoryUpdated", uid: UID });
    expect(() => talkThrough(builder, UID, "beekeeper_tobin", ["Could I have some honey?"])).toThrow();
    expect(countItemsOfType(state.player_inventories[UID]!.slots, "honey")).toBe(2);
  });

  test("is forgotten when the player leaves", () => {
    const builder = tutorialBuilder();
    standBesideNpc(builder, UID, "wren");
    talkThrough(builder, UID, "wren");
    builder.leaveGame(UID);
    expect(builder.exportState().npc_conversations?.[UID]).toBeUndefined();
  });

  test("finds nobody to talk to in a world without NPCs", () => {
    const builder = flatOverworldBuilder();
    const state = builder.exportState();
    expect(state.npcs).toBeUndefined();
    const uid = Object.keys(state.player_positions)[0]!;
    builder.applyTalkToNpc({ type: "talkToNpc", uid, npc_id: "wren", timestamp: 0 });
    expect(builder.drainNpcLog()).toEqual([]);
  });
});
