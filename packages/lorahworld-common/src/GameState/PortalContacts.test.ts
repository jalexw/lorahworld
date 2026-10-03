import { describe, it, expect } from "bun:test";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import { detectPortalContacts } from "./simulation/detect-portal-contacts";
import { createWorldBlock, type BlockCellPosition } from "@/Blocks/Block";
import { getWorldBlock, setWorldBlock } from "@/Blocks/WorldBlockData";
import type { WorldJoinRequest } from "@/SocketEvents/JoinGameRequest";
import type { IGameStateBuilder } from "./IGameStateBuilder";
import type { ILorahworldServerGameState } from "./game-state-schema";
import { DefaultCharacterAppearance } from "@/player";
import giveInventoryItem from "@/tests/giveInventoryItem";

const UID = "11111111-1111-4111-8111-111111111111";
const WORLD_ID = "example";
const DESTINATION = "far_realm";
/**
 * A classic-build character (the default look is on the shorter petite build): their
 * sampled body reaches from the ground to well over a block up.
 */
const APPEARANCE = { ...DefaultCharacterAppearance, rigStyle: "classic" } as const;

function joinRequestFor(uid: string): WorldJoinRequest {
  return {
    type: "join",
    uid,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: uid,
      name: `p${uid.slice(0, 6)}`,
      appearance: APPEARANCE,
    },
  };
}

/** A state with one spawned player standing at the given position. */
function stateWithPlayerAt(
  position: [number, number, number],
): ILorahworldServerGameState {
  const builder: IGameStateBuilder =
    LorahworldServerGameStateBuilder.defaultGameStateBuilder({
      world_id: WORLD_ID,
      config: MockServerConfig,
      logger,
    });
  builder.joinGame(joinRequestFor(UID));
  builder.spawnPlayerImmediate(UID);
  const state = builder.exportState();
  state.player_positions[UID]!.position = position;
  return state;
}

function putPortal(
  state: ILorahworldServerGameState,
  cell: BlockCellPosition,
  // null = an inert portal with no destination
  destination: string | null = DESTINATION,
): void {
  setWorldBlock(
    state.blocks,
    createWorldBlock(
      "PORTAL",
      cell,
      destination !== null ? { portal_destination: destination } : undefined,
    ),
    MockServerConfig.chunk_size,
  );
}

describe("detectPortalContacts", () => {
  it("reports a living player standing inside a portal cell", () => {
    const state = stateWithPlayerAt([0.5, 0, 0.5]);
    putPortal(state, [0, 0, 0]);
    expect(detectPortalContacts(state)).toEqual([
      { uid: UID, destination_world_id: DESTINATION },
    ]);
  });

  it("reports a portal at chest height (floating one block up)", () => {
    const state = stateWithPlayerAt([0.5, 0, 0.5]);
    putPortal(state, [0, 1, 0]);
    expect(detectPortalContacts(state)).toHaveLength(1);
  });

  it("ignores a portal above the player's head", () => {
    const state = stateWithPlayerAt([0.5, 0, 0.5]);
    putPortal(state, [0, 2, 0]);
    expect(detectPortalContacts(state)).toHaveLength(0);
  });

  it("ignores the cell next to the player", () => {
    const state = stateWithPlayerAt([0.5, 0, 0.5]);
    putPortal(state, [1, 0, 0]);
    expect(detectPortalContacts(state)).toHaveLength(0);
  });

  it("ignores portals without a destination (inert)", () => {
    const state = stateWithPlayerAt([0.5, 0, 0.5]);
    putPortal(state, [0, 0, 0], null);
    expect(detectPortalContacts(state)).toHaveLength(0);
  });

  it("ignores a portal that points at the world it is in", () => {
    const state = stateWithPlayerAt([0.5, 0, 0.5]);
    putPortal(state, [0, 0, 0], WORLD_ID);
    expect(detectPortalContacts(state)).toHaveLength(0);
  });

  it("ignores non-portal blocks in the player's cells", () => {
    const state = stateWithPlayerAt([0.5, 0, 0.5]);
    setWorldBlock(
      state.blocks,
      createWorldBlock("LEAVES", [0, 0, 0]),
      MockServerConfig.chunk_size,
    );
    expect(detectPortalContacts(state)).toHaveLength(0);
  });

  it("ignores dead players", () => {
    const state = stateWithPlayerAt([0.5, 0, 0.5]);
    putPortal(state, [0, 0, 0]);
    state.player_states[UID]!.health = 0;
    expect(detectPortalContacts(state)).toHaveLength(0);
  });
});

describe("portal block placement", () => {
  it("stores the portal destination on the placed block and in the edit log", () => {
    const builder: IGameStateBuilder =
      LorahworldServerGameStateBuilder.defaultGameStateBuilder({
        world_id: WORLD_ID,
        config: MockServerConfig,
        logger,
      });
    builder.joinGame(joinRequestFor(UID));
    builder.spawnPlayerImmediate(UID);
    const preState = builder.exportState();
    preState.player_positions[UID]!.position = [0.5, 0, 0.5];
    giveInventoryItem(preState, UID, "portal_block", 1, 0);

    builder.applyPlaceBlock({
      type: "placeBlock",
      uid: UID,
      position: [2, 0, 0],
      block_type: "PORTAL",
      inventory_slot: 0,
      portal_destination: DESTINATION,
      timestamp: Date.now(),
    });

    const state = builder.exportState();
    const placed = getWorldBlock(state.blocks, [2, 0, 0]);
    expect(placed?.block_type).toBe("PORTAL");
    expect(placed?.portal_destination).toBe(DESTINATION);

    const edits = builder.drainBlockEdits();
    expect(edits).toHaveLength(1);
    expect(edits[0]).toMatchObject({
      kind: "blockPlaced",
      block: { block_type: "PORTAL", portal_destination: DESTINATION },
    });
  });
});

describe("createWorldBlock portal destinations", () => {
  it("attaches a destination to PORTAL blocks only", () => {
    const portal = createWorldBlock("PORTAL", [0, 0, 0], {
      portal_destination: DESTINATION,
    });
    expect(portal.portal_destination).toBe(DESTINATION);
    expect(
      createWorldBlock("PORTAL", [0, 0, 0]).portal_destination,
    ).toBeUndefined();
    expect(() =>
      createWorldBlock("DIRT", [0, 0, 0], { portal_destination: DESTINATION }),
    ).toThrow();
  });
});
