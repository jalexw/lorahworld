// join-world.ts
//
// A validated playerJoin, end to end: load the character and what it
// carried, settle where it goes — the default world, a pending world
// swap's destination, or (for a character new to the server) the tutorial
// world (see tutorial-join-route.ts) — and place the socket in that world.

import type { JoinGameRequest, WorldJoinRequest } from "@lorahworld/common/JoinGameRequest";
import type { Character, PersistedCharacterState } from "@lorahworld/common/player";
import type { CharacterTutorialStatus } from "@lorahworld/common/Tutorial";
import type { AnnounceWorldJoinedEvent } from "@lorahworld/common/SocketEvents";
import type { IGameServerSocket } from "@/transport/GameServerTransport";
import type WorldHandle from "../WorldHandle";
import { playerRoomName, worldRoomName } from "../room-names";
import { resolveTutorialJoinRoute, type TTutorialJoinRoute } from "../tutorial-join-route";
import type { IPendingWorldSwap } from "./PendingWorldSwaps";
import type { IWorldManagerState } from "./WorldManagerState";
import {
  buildWorldJoinRequest,
  chooseJoinWorld,
  isLeftoverTutorialSave,
  type IJoinDestination,
} from "./join-destination";
import {
  finishTutorialForJoin,
  loadOwnedCharacter,
  loadPersistedCharacterState,
  loadTutorialStatus,
  rejectJoin,
} from "./join-loading";

/** What a join is told while the server shuts down. */
export const SERVER_SHUTTING_DOWN_JOIN_REJECTION =
  "The server is shutting down. Try again once it is back." as const satisfies string;

/** Refuse a join (telling the socket) when the server is shutting down. */
function refuseJoinWhileShuttingDown(
  state: IWorldManagerState,
  socket: IGameServerSocket,
  uid: string,
): boolean {
  if (!state.shuttingDown) {
    return false;
  }
  state.opts.logger.log(`Rejecting join from player '${uid}': the server is shutting down.`);
  rejectJoin(socket, SERVER_SHUTTING_DOWN_JOIN_REJECTION);
  return true;
}

/**
 * Handle a validated playerJoin: resolve the requested character, verify it
 * belongs to the joining user, and place the socket into the default world —
 * or into the destination a pending world swap recorded for this player
 * (an admin `swapWorld` command or a portal contact; see world-swap.ts) —
 * or, for a character new to the server, into the tutorial world.
 */
export async function joinWorld(
  state: IWorldManagerState,
  socket: IGameServerSocket,
  req: JoinGameRequest,
): Promise<void> {
  const { opts } = state;
  if (refuseJoinWhileShuttingDown(state, socket, req.uid)) {
    return;
  }
  const character: Character | null = await loadOwnedCharacter(opts, socket, req);
  if (!character) {
    return;
  }
  let persisted_state: PersistedCharacterState | null =
    await loadPersistedCharacterState(state, req.uid, character.character_id);
  const pendingSwap: IPendingWorldSwap | null = state.swaps.take(req.uid);
  // The tutorial: a new character goes in, and one stepping out through
  // its rift (or sent elsewhere) leaves it behind for good — set out
  // afresh, with what they carried in it wiped
  const tutorialStatus: CharacterTutorialStatus | null | undefined =
    await loadTutorialStatus(opts, socket, req.uid, character.character_id);
  if (tutorialStatus === undefined) {
    return; // refused already
  }
  const tutorial_world_id: string | null = opts.tutorial?.world_id ?? null;
  const route: TTutorialJoinRoute = resolveTutorialJoinRoute({
    status: tutorialStatus,
    policy: opts.tutorial ?? null,
    pending_swap: pendingSwap,
  });
  if (route.kind === "world" && route.finish) {
    if (!(await finishTutorialForJoin(opts, socket, req.uid, character, route.finish))) {
      return;
    }
    persisted_state = null;
  } else if (isLeftoverTutorialSave(tutorialStatus, tutorial_world_id, persisted_state)) {
    persisted_state = null;
  }

  const destination: IJoinDestination = chooseJoinWorld({
    route,
    tutorial_world_id,
    pending_swap: pendingSwap,
    default_world_id: opts.defaultWorldId,
    isClosing: (world_id: string): boolean => state.worlds.isClosing(world_id),
  });
  const worldId: string = destination.world_id;
  if (destination.abandoned_swap_world_id !== undefined) {
    opts.logger.log(
      `Pending swap destination '${destination.abandoned_swap_world_id}' for player '${req.uid}' is being deleted; joining the default world instead.`,
    );
  }
  if (state.worlds.isClosing(worldId)) {
    opts.logger.log(
      `Rejecting join from player '${req.uid}': world '${worldId}' is being deleted.`,
    );
    rejectJoin(socket, "The world is currently being deleted. Try again shortly.");
    return;
  }
  // Checked again: the server may have begun shutting down while the
  // character loaded, and a world spawned now would never be stopped
  if (refuseJoinWhileShuttingDown(state, socket, req.uid)) {
    return;
  }
  const handle: WorldHandle = state.worlds.ensure(worldId);
  handle.addPlayer();
  state.sockets.associate(socket.id, {
    world_id: worldId,
    uid: req.uid,
    character_id: character.character_id,
    character_name: character.name,
    character_appearance: character.appearance,
  });
  opts.onPlayersChanged?.();
  // Enqueue the join before awaiting room membership so it is ordered ahead
  // of any later inputs from this socket.
  const worldJoin: WorldJoinRequest = buildWorldJoinRequest({
    uid: req.uid,
    character,
    persisted_state,
    world_id: worldId,
    pending_swap: pendingSwap,
    modes: state.modes.joinModes(req.uid),
    party_id: opts.getPlayerPartyId?.(req.uid) ?? null,
  });
  handle.sendInput({ type: "input", kind: "join", req: worldJoin });
  // Mark the start of this world session in the socket's event stream
  // before it can hear anything from the world: whatever reached it
  // before (the tail of the world it just left — a swap's leave is only
  // handled once the client has remounted) is from somewhere else, and
  // the client clears its world-scoped state on this event.
  socket.emit("worldJoined", {
    type: "worldJoined",
    uid: req.uid,
    character_id: character.character_id,
    world: worldId,
  } satisfies AnnounceWorldJoinedEvent);
  // The world room receives world-wide broadcasts; the per-player room
  // receives payloads targeted at this player (terrain chunk streaming).
  await socket.join(worldRoomName(worldId));
  await socket.join(playerRoomName(worldId, req.uid));
  opts.logger.log(
    `Player '${req.uid}' joined world '${worldId}' as character '${character.name}' (socket '${socket.id}').`,
  );
}
