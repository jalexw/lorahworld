// GameTickFishing.test.ts
//
// Fishing through the real game loop on the lake test world: an angler at
// the pier's end casts into the deep water — the cast, the bite and the
// catch announced to the world — and reels in a fish when it bites; a
// player arriving is told of a line already out.

import { describe, expect, test } from "bun:test";
import type {
  AnnounceFishingLineUpdatedEvent,
  CastFishingLineRequest,
  ReelFishingLineRequest,
} from "@lorahworld/common/SocketEvents";
import { LakeTestWorld, lakeTestWorldLayout } from "@lorahworld/common/TestWorlds";
import { countItemsOfType, createInventoryItem } from "@lorahworld/common/Inventory";
import { getFishingCatchDefinition } from "@lorahworld/common/Fishing";
import { makeTestWorldHarness, server_config } from "@/tests/test-world-harness";

const layout = lakeTestWorldLayout();

/** An angler at the pier's end, a fishing rod in hand. */
function anglerOnThePier(events: AnnounceFishingLineUpdatedEvent[], snapshots: AnnounceFishingLineUpdatedEvent[] = []) {
  const harness = makeTestWorldHarness(LakeTestWorld, {
    listeners: {
      fishingLineUpdated: (event, to_uid) => (to_uid ? snapshots : events).push(event),
    },
  });
  harness.spawn();
  harness.teleport([layout.pier.max_x + 0.5, layout.pier.top_y, (layout.pier.min_z + layout.pier.max_z) / 2 + 0.5]);
  harness.state.player_inventories[harness.uid]!.slots[0] = createInventoryItem("fishing_rod", 0, 1);
  return harness;
}

function castAt(uid: string, target: [number, number, number]): CastFishingLineRequest {
  return { type: "castFishingLine", uid, inventory_slot: 0, target, timestamp: Date.now() };
}

describe("Game tick fishing", () => {
  test("an angler casts off the pier, a fish bites, and reeling it in lands it", () => {
    const events: AnnounceFishingLineUpdatedEvent[] = [];
    const harness = anglerOnThePier(events);
    const target: [number, number, number] = [layout.pier.max_x + 8, 0, -5];
    harness.runTick([castAt(harness.uid, target)]);
    expect(events.at(-1)).toMatchObject({
      type: "fishingLineUpdated",
      world: LakeTestWorld.world_id,
      uid: harness.uid,
      reason: "cast",
      line: { float_position: target, biting: false },
    });
    for (let tick = 0; tick < server_config.tickrate * 30 && events.at(-1)!.reason !== "bite"; tick++) {
      harness.runTick();
    }
    expect(events.at(-1)!.reason).toBe("bite");
    expect(events.at(-1)!.line?.biting).toBe(true);
    const reel: ReelFishingLineRequest = { type: "reelFishingLine", uid: harness.uid, timestamp: Date.now() };
    harness.runTick([reel]);
    const caught = events.at(-1)!;
    expect(caught.reason).toBe("caught");
    expect(caught.line).toBeNull();
    const definition = getFishingCatchDefinition(caught.catch!.catch_id);
    expect(countItemsOfType(harness.state.player_inventories[harness.uid]!.slots, definition.item_type_id)).toBe(
      caught.catch!.quantity,
    );
    expect(harness.state.player_skills[harness.uid]?.fishing?.experience).toBe(definition.experience);
    expect(harness.state.fishing_lines).toBeUndefined();
  });

  test("a cast at the dry shore or past the rod's reach is refused", () => {
    const events: AnnounceFishingLineUpdatedEvent[] = [];
    const harness = anglerOnThePier(events);
    harness.runTick([castAt(harness.uid, [0, layout.land_y, 0])]);
    harness.runTick([castAt(harness.uid, [layout.pier.max_x + 40, 0, -5])]);
    expect(events).toEqual([]);
    expect(harness.state.fishing_lines).toBeUndefined();
  });

  test("a player arriving is told of a line already out", () => {
    const events: AnnounceFishingLineUpdatedEvent[] = [];
    const snapshots: AnnounceFishingLineUpdatedEvent[] = [];
    const harness = anglerOnThePier(events, snapshots);
    harness.runTick([castAt(harness.uid, [layout.pier.max_x + 6, 0, -5])]);
    const newcomer = crypto.randomUUID();
    harness.runTick([
      {
        type: "join",
        uid: newcomer,
        character: {
          character_id: crypto.randomUUID(),
          owner_uid: newcomer,
          name: "newcomer",
          appearance: harness.state.player_appearances[harness.uid]!,
        },
      },
    ]);
    expect(snapshots).toHaveLength(1);
    expect(snapshots[0]).toMatchObject({ uid: harness.uid, reason: "snapshot", line: { biting: false } });
  });
});
