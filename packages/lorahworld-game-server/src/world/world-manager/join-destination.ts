// join-destination.ts
//
// The pure decisions of a join, once its character is loaded: which world
// it lands in, whether the save it resumes from is really theirs, and what
// the world's game loop is told.

import type { WorldJoinRequest } from "@lorahworld/common/JoinGameRequest";
import type { Character, PersistedCharacterState } from "@lorahworld/common/player";
import type { CharacterTutorialStatus } from "@lorahworld/common/Tutorial";
import type { TTutorialJoinRoute } from "../tutorial-join-route";
import type { IPendingWorldSwap } from "./PendingWorldSwaps";
import type { IPlayerJoinModes } from "./PlayerModes";

export interface IJoinDestinationInput {
  route: TTutorialJoinRoute;
  /** Null when the server runs no tutorial. */
  tutorial_world_id: string | null;
  pending_swap: IPendingWorldSwap | null;
  default_world_id: string;
  isClosing: (world_id: string) => boolean;
}

export interface IJoinDestination {
  world_id: string;
  /**
   * The pending swap's destination, given up for the default world because
   * it is being deleted (rather than bouncing the player with a rejection).
   */
  abandoned_swap_world_id?: string;
}

/**
 * Where a join lands: the tutorial for a character routed into it, else a
 * pending swap's destination, else the default world. The caller still
 * refuses a destination being deleted (the default world or the tutorial).
 */
export function chooseJoinWorld(input: IJoinDestinationInput): IJoinDestination {
  const world_id: string =
    input.route.kind === "tutorial" && input.tutorial_world_id !== null
      ? input.tutorial_world_id
      : (input.pending_swap?.world_id ?? input.default_world_id);
  if (
    input.route.kind === "world" &&
    world_id !== input.default_world_id &&
    input.isClosing(world_id)
  ) {
    return { world_id: input.default_world_id, abandoned_swap_world_id: world_id };
  }
  return { world_id };
}

/**
 * Whether a character's save is the tutorial's rather than theirs: one
 * written there that landed after the character left the tutorial behind
 * (a slow write).
 */
export function isLeftoverTutorialSave(
  status: CharacterTutorialStatus | null,
  tutorial_world_id: string | null,
  persisted_state: PersistedCharacterState | null,
): boolean {
  return (
    status !== "pending" &&
    tutorial_world_id !== null &&
    persisted_state?.location?.world_id === tutorial_world_id
  );
}

export interface IWorldJoinRequestInput {
  uid: string;
  character: Character;
  persisted_state: PersistedCharacterState | null;
  world_id: string;
  pending_swap: IPendingWorldSwap | null;
  modes: IPlayerJoinModes;
  /** The party they are in (the parties span worlds), if any. */
  party_id: string | null;
}

/** The join the world's game loop is handed. */
export function buildWorldJoinRequest(input: IWorldJoinRequestInput): WorldJoinRequest {
  const { pending_swap } = input;
  return {
    type: "join",
    uid: input.uid,
    character: input.character,
    persisted_state: input.persisted_state,
    // A portal that said where to arrive (a dungeon's way out) — unless
    // the swap fell back to another world
    ...(pending_swap?.arrival_position && pending_swap.world_id === input.world_id
      ? { arrival_position: pending_swap.arrival_position }
      : {}),
    ...input.modes,
    ...(input.party_id ? { party_id: input.party_id } : {}),
  };
}
