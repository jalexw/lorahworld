// join-loading.ts
//
// What a join reads from the stores before it can place anyone: the
// character (and that it is the joining user's), what it carried out of
// its last world, and where it stands with the tutorial. A read that fails
// refuses the join with a `joinRejected` — except the carried state, whose
// bad row must never lock a character out of the game.

import type { JoinGameRequest } from "@lorahworld/common/JoinGameRequest";
import type { Character, PersistedCharacterState } from "@lorahworld/common/player";
import type {
  CharacterTutorialOutcome,
  CharacterTutorialStatus,
} from "@lorahworld/common/Tutorial";
import type { IGameServerSocket } from "@/transport/GameServerTransport";
import describeError from "@/utils/describeError";
import type { IWorldManagerOpts } from "./IWorldManagerOpts";
import type { IWorldManagerState } from "./WorldManagerState";

export function rejectJoin(socket: IGameServerSocket, reason: string): void {
  socket.emit("joinRejected", { reason });
}

/**
 * The character a join names, or null (the join refused) when it cannot be
 * loaded, does not exist, or belongs to someone else.
 */
export async function loadOwnedCharacter(
  opts: IWorldManagerOpts,
  socket: IGameServerSocket,
  req: JoinGameRequest,
): Promise<Character | null> {
  let character: Character | null;
  try {
    character = await opts.characters.get(req.character_id);
  } catch (e: unknown) {
    opts.logger.error(
      `Failed to load character '${req.character_id}' for player '${req.uid}': ${describeError(e)}`,
    );
    rejectJoin(socket, "Failed to load the requested character.");
    return null;
  }
  if (!character || character.owner_uid !== req.uid) {
    opts.logger.error(
      `Rejecting join from player '${req.uid}': character '${req.character_id}' ${character ? "belongs to a different user" : "does not exist"}.`,
    );
    rejectJoin(socket, "Requested character does not belong to the authenticated user.");
    return null;
  }
  return character;
}

/**
 * What the character carried out of their last world, for the join to
 * resume from: waits for the save of the world they just left (if any)
 * so a rejoin never loads a stale row. A row that cannot be read (or
 * fails validation) is logged and treated as nothing persisted.
 */
export async function loadPersistedCharacterState(
  state: IWorldManagerState,
  uid: string,
  character_id: string,
): Promise<PersistedCharacterState | null> {
  await state.leaveSaves.pending(uid);
  try {
    return await state.opts.characterStates.get(character_id);
  } catch (e: unknown) {
    state.opts.logger.error(
      `Failed to load the persisted state of character '${character_id}' for player '${uid}'; joining with a fresh state: ${describeError(e)}`,
    );
    return null;
  }
}

/**
 * Where a joining character stands with the tutorial: null when the
 * server runs no tutorial; undefined when it could not be read, in which
 * case the join has been refused (sending a new character past the
 * tutorial — or a seasoned one into it — on a database hiccup would be
 * for good).
 */
export async function loadTutorialStatus(
  opts: IWorldManagerOpts,
  socket: IGameServerSocket,
  uid: string,
  character_id: string,
): Promise<CharacterTutorialStatus | null | undefined> {
  if (!opts.tutorial) {
    return null;
  }
  try {
    return (await opts.characters.getTutorialStatus(character_id)) ?? null;
  } catch (e: unknown) {
    opts.logger.error(
      `Failed to load the tutorial status of character '${character_id}' for player '${uid}': ${describeError(e)}`,
    );
    rejectJoin(socket, "Failed to load the requested character.");
    return undefined;
  }
}

/**
 * Leave the tutorial behind for good as the character joins elsewhere;
 * false (the join refused) when that cannot be recorded.
 */
export async function finishTutorialForJoin(
  opts: IWorldManagerOpts,
  socket: IGameServerSocket,
  uid: string,
  character: Character,
  outcome: CharacterTutorialOutcome,
): Promise<boolean> {
  try {
    await opts.characters.finishTutorial(character.character_id, outcome);
  } catch (e: unknown) {
    opts.logger.error(
      `Failed to finish the tutorial of character '${character.character_id}' for player '${uid}': ${describeError(e)}`,
    );
    rejectJoin(socket, "Failed to leave the tutorial. Try again shortly.");
    return false;
  }
  opts.logger.log(
    `Character '${character.name}' of player '${uid}' ${outcome} the tutorial; they set out afresh.`,
  );
  return true;
}
