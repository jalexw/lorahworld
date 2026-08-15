"use client";

import { useRef, type ReactElement } from "react";
import type { Group } from "three";
import CharacterModel from "@/game/character/CharacterModel";
import { useCharacterAnimations } from "@/game/character/CharacterAnimations";
import useCharacterAnimationsController from "@/game/hooks/useCharacterAnimationsController";
import useCharacterRotationController from "@/game/hooks/useCharacterRotationController";
import useCharacterPositionController from "@/game/hooks/useCharacterPositionController";
import useCharacterMovementReference from "@/game/hooks/useCharacterMovementReference";
import useCharacterSpawnFadeIn from "@/game/hooks/useCharacterSpawnFadeIn";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import useControlledPlayerWorldId from "@/game/hooks/useControlledPlayerWorldId";
import useGameServerConfigStore from "@/hooks/useGameServerConfigStore";
import usePlayerMovementsStore from "@/stores/usePlayerMovementsStore";
import usePlayerAppearancesStore from "@/stores/usePlayerAppearancesStore";
import usePlayerStatesStore from "@/stores/usePlayerStatesStore";
import DefaultCharacterAppearance from "@/lib/DefaultCharacterAppearance";
import BillboardHealthBar from "./BillboardHealthBar";
import { getCharacterHeightScale } from "@lorahworld/common/player";
import type { WorldId } from "@lorahworld/common/WorldDefinition";

/**
 * Height above a character's feet to float their overhead health bar at, for
 * the classic rig (appearance height scale 1): the rig's head tops out around
 * y≈2.9 (head joint at 2.2 + the head sphere), so this clears the default
 * head with room for most hair styles. A specific character's bar floats at
 * this times their appearance's height scale, since the whole model scales
 * with it.
 */
export const PLAYER_HEALTH_BAR_HEIGHT = 3.15;

/**
 * The overhead health bar for a remote player, floating above their head.
 * Health arrives through the per-tick `playerStateUpdated` broadcasts and the
 * maximum comes from the server's public config; the bar renders once both
 * are known. (The controlled player reads their health off the HUD instead —
 * no bar over their own head.)
 */
function RemotePlayerHealthBar({
  uid,
  heightScale,
}: {
  uid: string;
  heightScale: number;
}): ReactElement | null {
  const health: number | undefined = usePlayerStatesStore(
    (state) => state.player_states[uid]?.health,
  );
  // Read off the config store (populated by the HUD's useGameServerConfig)
  // rather than through the hook, which re-queries the server per mount.
  const maxHealth: number | undefined = useGameServerConfigStore(
    (state) => state.gameConfig?.max_health,
  );

  if (typeof health !== "number" || typeof maxHealth !== "number") {
    return null;
  }
  return (
    <BillboardHealthBar
      health={health}
      maxHealth={maxHealth}
      heightAboveBase={PLAYER_HEALTH_BAR_HEIGHT * heightScale}
    />
  );
}

export interface RemotePlayerProps {
  uid: string;
}

/**
 * Another player's character: the shared character controllers extrapolate
 * its position from the latest server movement broadcast (velocity ×
 * elapsed time, smoothed), turn the model toward its velocity, and pick the
 * movement animation (including the broadcast crouch state) — the same hooks
 * the controlled player renders through, just without a physics engine to
 * predict ahead with. Appearance comes from the world's player list /
 * join announcements, falling back to the default look for the brief window
 * before those arrive.
 */
function RemotePlayer({ uid }: RemotePlayerProps): ReactElement {
  const modelRef = useRef<Group | null>(null);

  const appearance = usePlayerAppearancesStore(
    (state) => state.appearances[uid],
  );

  const { actions } = useCharacterAnimations(modelRef);
  const movementRef = useCharacterMovementReference(uid);

  useCharacterAnimationsController({
    actions,
    movementRef,
    uid,
    isLocalPlayer: false,
    physicsEngine: null,
  });

  useCharacterRotationController({
    modelRef,
    movementRef,
    playerId: uid,
    isLocalPlayer: false,
    physicsEngine: null,
  });

  useCharacterPositionController({
    modelRef,
    movementRef,
    playerId: uid,
    isLocalPlayer: false,
    physicsEngine: null,
  });

  // A remote player only mounts once their first movement broadcast places
  // them, so mount time is spawn (or join) time — fade in right there.
  useCharacterSpawnFadeIn(modelRef);

  return (
    <CharacterModel
      ref={modelRef}
      appearance={appearance ?? DefaultCharacterAppearance}
      heldItemTypeId={null}
    >
      <RemotePlayerHealthBar
        uid={uid}
        heightScale={getCharacterHeightScale(appearance)}
      />
    </CharacterModel>
  );
}

/**
 * Renders every *other* player in the controlled player's world. Subscribes
 * only to the set of remote uids with movement data (as a joined string, so
 * per-tick movement broadcasts never re-render the list — each character
 * tracks its own movement through refs in the frame loop, exactly like the
 * mobs).
 */
export function MultiPlayerRenderer(): ReactElement {
  const localUid: string = useActiveUserUid();
  const worldId: WorldId | null = useControlledPlayerWorldId();

  const remoteUidsKey: string = usePlayerMovementsStore((state) =>
    worldId === null
      ? ""
      : Object.keys(state.player_positions)
          .filter(
            (uid) =>
              uid !== localUid &&
              state.player_positions[uid]?.world === worldId,
          )
          .sort()
          .join("\n"),
  );
  const remoteUids: readonly string[] =
    remoteUidsKey.length > 0 ? remoteUidsKey.split("\n") : [];

  return (
    <>
      {remoteUids.map((uid: string) => (
        <RemotePlayer key={uid} uid={uid} />
      ))}
    </>
  );
}

export default MultiPlayerRenderer;
