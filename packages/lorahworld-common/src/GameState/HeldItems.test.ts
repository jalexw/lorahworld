import { describe, expect, it } from "bun:test";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import giveInventoryItem from "@/tests/giveInventoryItem";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import type { WorldJoinRequest } from "@/SocketEvents/JoinGameRequest";
import type { PersistedCharacterState } from "@/player/persisted-character-state";
import { DefaultCharacterAppearance } from "@/player";
import { createInventoryItem } from "@/Inventory/createInventoryItem";
import { createEmptyInventorySlots } from "@/Inventory/inventory-slots";
import { createDefaultPlayerStats } from "@/PlayerStats";
import { createSelectHeldItemRequestSchema } from "@/SocketEvents";
import { z } from "zod";
import { isValidGameState } from "./is-valid-game-state";

const ALICE = "11111111-1111-4111-8111-111111111111";
const BOB = "22222222-2222-4222-8222-222222222222";

function joinRequestFor(uid: string, persisted: PersistedCharacterState | null = null): WorldJoinRequest {
  return {
    type: "join",
    uid,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: uid,
      name: `p${uid.slice(0, 6)}`,
      appearance: DefaultCharacterAppearance,
    },
    ...(persisted ? { persisted_state: persisted } : {}),
  };
}

/** A character saved with a torch in their first hotbar slot. */
function carryingATorch(): PersistedCharacterState {
  const slots = createEmptyInventorySlots();
  slots[0] = createInventoryItem("torch", 0, 3);
  return {
    inventory: { slots },
    stats: createDefaultPlayerStats(),
    vitals: null,
    location: null,
    equipment: null,
    skills: {},
  } as PersistedCharacterState;
}

function makeBuilder(): LorahworldServerGameStateBuilder {
  return LorahworldServerGameStateBuilder.fromGameState({
    state: LorahworldServerGameStateBuilder.defaultGameState("example"),
    config: MockServerConfig,
    logger,
  });
}

function select(builder: LorahworldServerGameStateBuilder, uid: string, hotbar_slot: number): void {
  builder.applySelectHeldItem({ type: "selectHeldItem", uid, hotbar_slot, timestamp: Date.now() });
}

function heldLog(builder: LorahworldServerGameStateBuilder) {
  return builder.drainInventoryLog().filter((entry) => entry.kind === "heldItemUpdated");
}

describe("held items", () => {
  it("a joiner holds their first hotbar slot, and the world is told when it holds something", () => {
    const builder = makeBuilder();
    builder.joinGame(joinRequestFor(ALICE, carryingATorch()));
    const state = builder.exportState();
    expect(state.player_held_items?.[ALICE]).toEqual({ hotbar_slot: 0, item_type_id: "torch" });
    expect(heldLog(builder)).toEqual([{ kind: "heldItemUpdated", uid: ALICE }]);
    expect(isValidGameState(state)).toBeTrue();
  });

  it("an empty-handed joiner is announced to nobody, and is caught up on who holds what", () => {
    const builder = makeBuilder();
    builder.joinGame(joinRequestFor(ALICE, carryingATorch()));
    builder.drainInventoryLog();
    builder.joinGame(joinRequestFor(BOB));
    expect(heldLog(builder)).toEqual([{ kind: "heldItemUpdated", uid: ALICE, to_uid: BOB }]);
  });

  it("selecting another slot holds what the server's inventory has there", () => {
    const builder = makeBuilder();
    builder.joinGame(joinRequestFor(ALICE));
    const state = builder.exportState();
    giveInventoryItem(state, ALICE, "iron_sword", 1, 4);
    builder.drainInventoryLog();
    select(builder, ALICE, 4);
    expect(state.player_held_items?.[ALICE]).toEqual({ hotbar_slot: 4, item_type_id: "iron_sword" });
    expect(heldLog(builder)).toEqual([{ kind: "heldItemUpdated", uid: ALICE }]);
    // Selecting an empty slot empties the hand; re-selecting it says nothing new
    select(builder, ALICE, 5);
    expect(state.player_held_items?.[ALICE]?.item_type_id).toBeNull();
    expect(heldLog(builder)).toHaveLength(1);
    select(builder, ALICE, 5);
    expect(heldLog(builder)).toHaveLength(0);
  });

  it("the tick's refresh notices the held stack changing under the hand", () => {
    const builder = makeBuilder();
    builder.joinGame(joinRequestFor(ALICE, carryingATorch()));
    const state = builder.exportState();
    builder.drainInventoryLog();
    // The torches are thrown away: the hand is empty now
    state.player_inventories[ALICE]!.slots = createEmptyInventorySlots();
    builder.refreshHeldItems();
    expect(state.player_held_items?.[ALICE]?.item_type_id).toBeNull();
    expect(heldLog(builder)).toEqual([{ kind: "heldItemUpdated", uid: ALICE }]);
    // Nothing changed since: nothing to say
    builder.refreshHeldItems();
    expect(heldLog(builder)).toHaveLength(0);
  });

  it("is ignored for players not in the world, and forgotten on leave", () => {
    const builder = makeBuilder();
    select(builder, BOB, 2);
    expect(builder.exportState().player_held_items?.[BOB]).toBeUndefined();
    builder.joinGame(joinRequestFor(ALICE));
    builder.leaveGame(ALICE);
    expect(builder.exportState().player_held_items?.[ALICE]).toBeUndefined();
  });

  it("the wire refuses slots outside the hotbar", () => {
    const schema = createSelectHeldItemRequestSchema(z);
    const request = { type: "selectHeldItem", uid: ALICE, hotbar_slot: 9, timestamp: 1 };
    expect(schema.safeParse(request).success).toBeTrue();
    expect(schema.safeParse({ ...request, hotbar_slot: 10 }).success).toBeFalse();
    expect(schema.safeParse({ ...request, hotbar_slot: -1 }).success).toBeFalse();
  });
});
