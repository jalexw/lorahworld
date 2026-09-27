import { describe, it, expect } from "bun:test";
import { z } from "zod";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import createLorahworldGameStateSchema from "./game-state-schema";
import { getWorldBlock, setWorldBlock } from "@/Blocks/WorldBlockData";
import { createWorldBlock } from "@/Blocks/Block";
import { BLOCK_INTERACTION_REACH } from "@/Blocks/Block";
import type {
  PlaceBlockRequest,
  StartBreakingBlockRequest,
} from "@/SocketEvents";
import { getBlockBreakTicks, getBlockBreakSeconds } from "@/Inventory/block-breaking";
import mineBlock from "@/tests/mineBlock";
import type { WorldJoinRequest } from "@/SocketEvents/JoinGameRequest";
import type { IGameStateBuilder } from "./IGameStateBuilder";
import { DefaultCharacterAppearance } from "@/player";
import giveInventoryItem from "@/tests/giveInventoryItem";

const UID = "11111111-1111-4111-8111-111111111111";
const OTHER_UID = "22222222-2222-4222-8222-222222222222";

function makeBuilder(): IGameStateBuilder {
  const builder = LorahworldServerGameStateBuilder.defaultGameStateBuilder({
    world_id: "example",
    config: MockServerConfig,
    logger,
  });
  return builder;
}

function joinRequestFor(uid: string): WorldJoinRequest {
  return {
    type: "join",
    uid,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: uid,
      name: `p${uid.slice(0, 6)}`,
      appearance: DefaultCharacterAppearance,
    },
  };
}

function spawnAt(
  builder: IGameStateBuilder,
  uid: string,
  position: [number, number, number],
): void {
  builder.joinGame(joinRequestFor(uid));
  builder.spawnPlayerImmediate(uid);
  const state = builder.exportState();
  state.player_positions[uid]!.position = position;
  // Placements come out of the hotbar: stock slot 0 with the blocks the
  // requests below place (DIRT unless a test overrides the block type)
  giveInventoryItem(state, uid, "dirt_block", 64, 0);
  giveInventoryItem(state, uid, "leaves_block", 64, 1);
}

function placeRequest(
  position: [number, number, number],
  overrides: Partial<PlaceBlockRequest> = {},
): PlaceBlockRequest {
  return {
    type: "placeBlock",
    uid: UID,
    position,
    block_type: "DIRT",
    inventory_slot: 0,
    timestamp: Date.now(),
    ...overrides,
  };
}

function breakRequest(
  position: [number, number, number],
  inventory_slot: number = 0,
): StartBreakingBlockRequest {
  return {
    type: "startBreakingBlock",
    uid: UID,
    position,
    inventory_slot,
    timestamp: Date.now(),
  };
}

/** Slot 2 is empty in every test below: mining from it is bare-handed. */
const BARE_HAND_SLOT = 2;

describe("applyPlaceBlock / block breaking", () => {
  it("places a block within reach and logs + stores it", () => {
    const builder = makeBuilder();
    spawnAt(builder, UID, [0.5, 0, 0.5]);
    builder.applyPlaceBlock(placeRequest([2, 0, 0]));
    const state = builder.exportState();
    expect(getWorldBlock(state.blocks, [2, 0, 0])?.block_type).toBe("DIRT");
    expect(state.blocks.revision).toBe(1);
    const edits = builder.drainBlockEdits();
    expect(edits).toHaveLength(1);
    expect(edits[0]!.kind).toBe("blockPlaced");
    expect(builder.drainBlockEdits()).toHaveLength(0); // drained
  });

  it("keeps the game state schema-valid after block edits", () => {
    const builder = makeBuilder();
    spawnAt(builder, UID, [0.5, 0, 0.5]);
    builder.applyPlaceBlock(placeRequest([2, 0, 0]));
    const schema = createLorahworldGameStateSchema(z);
    expect(schema.safeParse(builder.exportState()).success).toBe(true);
  });

  it("rejects placements beyond the interaction reach", () => {
    const builder = makeBuilder();
    spawnAt(builder, UID, [0.5, 0, 0.5]);
    const far = Math.ceil(BLOCK_INTERACTION_REACH) + 2;
    builder.applyPlaceBlock(placeRequest([far, 0, 0]));
    expect(getWorldBlock(builder.exportState().blocks, [far, 0, 0])).toBeUndefined();
    expect(builder.drainBlockEdits()).toHaveLength(0);
  });

  it("rejects placing into an occupied cell", () => {
    const builder = makeBuilder();
    spawnAt(builder, UID, [0.5, 0, 0.5]);
    builder.applyPlaceBlock(placeRequest([2, 0, 0]));
    builder.applyPlaceBlock(placeRequest([2, 0, 0], { block_type: "STONE" }));
    const state = builder.exportState();
    expect(getWorldBlock(state.blocks, [2, 0, 0])?.block_type).toBe("DIRT");
    expect(builder.drainBlockEdits()).toHaveLength(1);
  });

  it("rejects placing a block entirely beneath the terrain surface", () => {
    const builder = makeBuilder();
    spawnAt(builder, UID, [0.5, 0, 0.5]);
    // The spawn plaza surface sits at y=0, so a cell topping out at y=0 is
    // fully buried.
    builder.applyPlaceBlock(placeRequest([2, -1, 0]));
    expect(
      getWorldBlock(builder.exportState().blocks, [2, -1, 0]),
    ).toBeUndefined();
    expect(builder.drainBlockEdits()).toHaveLength(0);
  });

  it("rejects placing a solid block into the cell a player stands in", () => {
    const builder = makeBuilder();
    spawnAt(builder, UID, [0.5, 0, 0.5]);
    spawnAt(builder, OTHER_UID, [3.5, 0, 0.5]);
    builder.applyPlaceBlock(placeRequest([3, 0, 0]));
    expect(
      getWorldBlock(builder.exportState().blocks, [3, 0, 0]),
    ).toBeUndefined();
    // ...but non-solid leaves may share the cell
    builder.applyPlaceBlock(placeRequest([3, 0, 0], { block_type: "LEAVES", inventory_slot: 1 }));
    expect(
      getWorldBlock(builder.exportState().blocks, [3, 0, 0])?.block_type,
    ).toBe("LEAVES");
  });

  it("ignores placements from dead or unspawned players", () => {
    const builder = makeBuilder();
    builder.applyPlaceBlock(placeRequest([2, 0, 0]));
    expect(getWorldBlock(builder.exportState().blocks, [2, 0, 0])).toBeUndefined();
  });

  it("breaks an existing block within reach after its hardness worth of ticks and logs it", () => {
    const builder = makeBuilder();
    spawnAt(builder, UID, [0.5, 0, 0.5]);
    builder.applyPlaceBlock(placeRequest([2, 0, 0]));
    builder.drainBlockEdits();
    const expectedTicks = getBlockBreakTicks("DIRT", null, MockServerConfig.tickrate);
    expect(expectedTicks).toBeGreaterThan(0);
    builder.applyStartBreakingBlock(breakRequest([2, 0, 0], BARE_HAND_SLOT));
    // The start is announced (with the bare-hand duration) but nothing
    // breaks until the ticks have been mined
    const started = builder.drainBlockEdits();
    expect(started).toEqual([
      {
        kind: "blockBreakingStarted",
        position: [2, 0, 0],
        by_uid: UID,
        duration_seconds: getBlockBreakSeconds("DIRT", null),
      },
    ]);
    expect(builder.exportState().block_breaking[UID]).toEqual({
      position: [2, 0, 0],
      inventory_slot: BARE_HAND_SLOT,
      progress_ticks: 0,
    });
    for (let tick = 0; tick < expectedTicks - 1; tick++) {
      builder.advanceBlockBreaking();
      expect(getWorldBlock(builder.exportState().blocks, [2, 0, 0])).toBeDefined();
    }
    expect(builder.drainBlockEdits()).toHaveLength(0);
    builder.advanceBlockBreaking();
    const state = builder.exportState();
    expect(getWorldBlock(state.blocks, [2, 0, 0])).toBeUndefined();
    expect(state.block_breaking[UID]).toBeUndefined();
    const edits = builder.drainBlockEdits();
    expect(edits).toHaveLength(1);
    expect(edits[0]!.kind).toBe("blockBroken");
  });

  it("keeps the game state schema-valid while a break is in progress", () => {
    const builder = makeBuilder();
    spawnAt(builder, UID, [0.5, 0, 0.5]);
    builder.applyPlaceBlock(placeRequest([2, 0, 0]));
    builder.applyStartBreakingBlock(breakRequest([2, 0, 0], BARE_HAND_SLOT));
    builder.advanceBlockBreaking();
    const schema = createLorahworldGameStateSchema(z);
    expect(schema.safeParse(builder.exportState()).success).toBe(true);
  });

  it("breaks zero-hardness decorations the instant mining starts", () => {
    const builder = makeBuilder();
    spawnAt(builder, UID, [0.5, 0, 0.5]);
    const state = builder.exportState();
    state.blocks.revision = 0;
    giveInventoryItem(state, UID, "tall_grass", 1, 3);
    builder.applyPlaceBlock(
      placeRequest([2, 0, 0], { block_type: "TALL_GRASS", inventory_slot: 3 }),
    );
    builder.drainBlockEdits();
    builder.applyStartBreakingBlock(breakRequest([2, 0, 0], BARE_HAND_SLOT));
    expect(getWorldBlock(builder.exportState().blocks, [2, 0, 0])).toBeUndefined();
    expect(builder.exportState().block_breaking[UID]).toBeUndefined();
    const edits = builder.drainBlockEdits();
    expect(edits.map((edit) => edit.kind)).toEqual(["blockBroken"]);
  });

  it("a tool with a mining speed for the block's material breaks it faster", () => {
    const builder = makeBuilder();
    spawnAt(builder, UID, [0.5, 0, 0.5]);
    const state = builder.exportState();
    giveInventoryItem(state, UID, "wood_block", 2, 3);
    giveInventoryItem(state, UID, "stone_axe", 1, 4);
    builder.applyPlaceBlock(
      placeRequest([2, 0, 0], { block_type: "WOOD_LOG", inventory_slot: 3 }),
    );
    builder.applyPlaceBlock(
      placeRequest([0, 0, 2], { block_type: "WOOD_LOG", inventory_slot: 3 }),
    );
    const bareHandTicks = mineBlock(builder, UID, [2, 0, 0], BARE_HAND_SLOT);
    const axeTicks = mineBlock(builder, UID, [0, 0, 2], 4);
    expect(bareHandTicks).toBe(
      getBlockBreakTicks("WOOD_LOG", null, MockServerConfig.tickrate),
    );
    expect(axeTicks).toBe(
      getBlockBreakTicks("WOOD_LOG", "stone_axe", MockServerConfig.tickrate),
    );
    expect(axeTicks).toBeLessThan(bareHandTicks);
    // The axe is no help on stone: same ticks as a bare hand
    expect(getBlockBreakTicks("STONE", "stone_axe", MockServerConfig.tickrate)).toBe(
      getBlockBreakTicks("STONE", null, MockServerConfig.tickrate),
    );
  });

  it("stopping forfeits the progress and is announced", () => {
    const builder = makeBuilder();
    spawnAt(builder, UID, [0.5, 0, 0.5]);
    builder.applyPlaceBlock(placeRequest([2, 0, 0]));
    builder.drainBlockEdits();
    builder.applyStartBreakingBlock(breakRequest([2, 0, 0], BARE_HAND_SLOT));
    builder.advanceBlockBreaking();
    builder.advanceBlockBreaking();
    builder.applyStopBreakingBlock({
      type: "stopBreakingBlock",
      uid: UID,
      timestamp: Date.now(),
    });
    expect(builder.exportState().block_breaking[UID]).toBeUndefined();
    expect(builder.drainBlockEdits().map((edit) => edit.kind)).toEqual([
      "blockBreakingStarted",
      "blockBreakingStopped",
    ]);
    // A stop with nothing in progress is harmless and silent
    builder.applyStopBreakingBlock({
      type: "stopBreakingBlock",
      uid: UID,
      timestamp: Date.now(),
    });
    expect(builder.drainBlockEdits()).toHaveLength(0);
    // Starting again counts from zero
    builder.applyStartBreakingBlock(breakRequest([2, 0, 0], BARE_HAND_SLOT));
    expect(builder.exportState().block_breaking[UID]!.progress_ticks).toBe(0);
    expect(getWorldBlock(builder.exportState().blocks, [2, 0, 0])).toBeDefined();
  });

  it("starting on another block replaces the current break", () => {
    const builder = makeBuilder();
    spawnAt(builder, UID, [0.5, 0, 0.5]);
    builder.applyPlaceBlock(placeRequest([2, 0, 0]));
    builder.applyPlaceBlock(placeRequest([0, 0, 2]));
    builder.drainBlockEdits();
    builder.applyStartBreakingBlock(breakRequest([2, 0, 0], BARE_HAND_SLOT));
    builder.advanceBlockBreaking();
    builder.applyStartBreakingBlock(breakRequest([0, 0, 2], BARE_HAND_SLOT));
    expect(builder.exportState().block_breaking[UID]).toEqual({
      position: [0, 0, 2],
      inventory_slot: BARE_HAND_SLOT,
      progress_ticks: 0,
    });
    expect(builder.drainBlockEdits().map((edit) => edit.kind)).toEqual([
      "blockBreakingStarted",
      "blockBreakingStopped",
      "blockBreakingStarted",
    ]);
  });

  it("walking out of reach abandons the break", () => {
    const builder = makeBuilder();
    spawnAt(builder, UID, [0.5, 0, 0.5]);
    builder.applyPlaceBlock(placeRequest([2, 0, 0]));
    builder.drainBlockEdits();
    builder.applyStartBreakingBlock(breakRequest([2, 0, 0], BARE_HAND_SLOT));
    builder.advanceBlockBreaking();
    builder.exportState().player_positions[UID]!.position = [
      BLOCK_INTERACTION_REACH + 5,
      0,
      0.5,
    ];
    builder.advanceBlockBreaking();
    expect(builder.exportState().block_breaking[UID]).toBeUndefined();
    expect(getWorldBlock(builder.exportState().blocks, [2, 0, 0])).toBeDefined();
    expect(builder.drainBlockEdits().map((edit) => edit.kind)).toEqual([
      "blockBreakingStarted",
      "blockBreakingStopped",
    ]);
  });

  it("the break goes with a player who leaves", () => {
    const builder = makeBuilder();
    spawnAt(builder, UID, [0.5, 0, 0.5]);
    builder.applyPlaceBlock(placeRequest([2, 0, 0]));
    builder.applyStartBreakingBlock(breakRequest([2, 0, 0], BARE_HAND_SLOT));
    builder.drainBlockEdits();
    builder.leaveGame(UID);
    expect(builder.exportState().block_breaking[UID]).toBeUndefined();
    expect(builder.drainBlockEdits()).toEqual([
      { kind: "blockBreakingStopped", position: [2, 0, 0], by_uid: UID },
    ]);
    builder.advanceBlockBreaking(); // nothing left to tick
    expect(builder.drainBlockEdits()).toHaveLength(0);
  });

  it("ignores breaking an empty cell", () => {
    const builder = makeBuilder();
    spawnAt(builder, UID, [0.5, 0, 0.5]);
    builder.applyStartBreakingBlock(breakRequest([2, 0, 0], BARE_HAND_SLOT));
    expect(builder.drainBlockEdits()).toHaveLength(0);
    expect(builder.exportState().block_breaking[UID]).toBeUndefined();
  });

  it("ignores breaking beyond the interaction reach", () => {
    const builder = makeBuilder();
    spawnAt(builder, UID, [0.5, 0, 0.5]);
    const far = Math.ceil(BLOCK_INTERACTION_REACH) + 2;
    const state = builder.exportState();
    setWorldBlock(
      state.blocks,
      createWorldBlock("DIRT", [far, 0, 0]),
      MockServerConfig.chunk_size,
    );
    builder.applyStartBreakingBlock(breakRequest([far, 0, 0], BARE_HAND_SLOT));
    expect(builder.drainBlockEdits()).toHaveLength(0);
    expect(getWorldBlock(state.blocks, [far, 0, 0])).toBeDefined();
  });

  it("solid placed blocks raise the ground; players walk into them like walls", () => {
    const builder = makeBuilder();
    spawnAt(builder, UID, [0.5, 0, 0.5]);
    builder.applyPlaceBlock(placeRequest([2, 0, 0]));
    // Walk the player east into the block for a couple of seconds
    const inputs = new Map([
      [
        UID,
        {
          type: "input" as const,
          uid: UID,
          moveRight: false,
          moveLeft: false,
          moveForward: false,
          moveBackward: true,
          jump: false,
          crouch: false,
          sprint: false,
          cameraYaw: Math.PI / 2, // backward of PI/2 heading = towards +x... see below
          sequence: 1,
          timestamp: Date.now(),
          socket_id: "test-socket",
        },
      ],
    ]);
    // moveBackward with cameraYaw=PI/2 pushes along -(sin(PI/2),cos(PI/2)) = (-1, 0)
    // — that's away from the block; use moveForward instead:
    inputs.get(UID)!.moveBackward = false;
    inputs.get(UID)!.moveForward = true;
    builder.setLatestPlayerInputs(inputs);
    for (let tick = 0; tick < 120; tick++) {
      builder.updatePlayerPositions();
    }
    const position = builder.exportState().player_positions[UID]!.position;
    // Blocked at the block's west face (x=2) minus nothing — the heightfield
    // wall stops the feet-level player from entering the cell.
    expect(position[0]).toBeLessThanOrEqual(2 + 1e-6);
    expect(position[1]).toBeLessThan(0.5); // never climbed on top
  });
});
