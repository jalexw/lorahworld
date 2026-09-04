import { describe, it, expect } from "bun:test";
import { z } from "zod";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import createLorahworldGameStateSchema from "./game-state-schema";
import { getWorldBlock } from "@/Blocks/WorldBlockData";
import { BLOCK_INTERACTION_REACH } from "@/Blocks/Block";
import type { PlaceBlockRequest, BreakBlockRequest } from "@/SocketEvents";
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

function breakRequest(position: [number, number, number]): BreakBlockRequest {
  return {
    type: "breakBlock",
    uid: UID,
    position,
    timestamp: Date.now(),
  };
}

describe("applyPlaceBlock / applyBreakBlock", () => {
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

  it("breaks an existing block within reach and logs it", () => {
    const builder = makeBuilder();
    spawnAt(builder, UID, [0.5, 0, 0.5]);
    builder.applyPlaceBlock(placeRequest([2, 0, 0]));
    builder.drainBlockEdits();
    builder.applyBreakBlock(breakRequest([2, 0, 0]));
    const state = builder.exportState();
    expect(getWorldBlock(state.blocks, [2, 0, 0])).toBeUndefined();
    const edits = builder.drainBlockEdits();
    expect(edits).toHaveLength(1);
    expect(edits[0]!.kind).toBe("blockBroken");
  });

  it("ignores breaking an empty cell", () => {
    const builder = makeBuilder();
    spawnAt(builder, UID, [0.5, 0, 0.5]);
    builder.applyBreakBlock(breakRequest([2, 0, 0]));
    expect(builder.drainBlockEdits()).toHaveLength(0);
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
