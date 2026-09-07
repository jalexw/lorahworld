"use client";

import {
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
  type RefObject,
} from "react";
import type { Group } from "three";
import CharacterModel, {
  measureCharacterModelTopY,
} from "@/game/character/CharacterModel";
import { useCharacterAnimations } from "@/game/character/CharacterAnimations";
import useCharacterAnimationsController from "@/game/hooks/useCharacterAnimationsController";
import useCharacterRotationController from "@/game/hooks/useCharacterRotationController";
import useCharacterPositionController from "@/game/hooks/useCharacterPositionController";
import useCharacterMovementReference from "@/game/hooks/useCharacterMovementReference";
import useCharacterOpacityFade from "@/game/hooks/useCharacterOpacityFade";
import { usePlayerIsDead } from "@/game/hooks/usePlayerAlive";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import useControlledPlayerWorldId from "@/game/hooks/useControlledPlayerWorldId";
import usePlayerMovementsStore from "@/stores/usePlayerMovementsStore";
import usePlayerAppearancesStore from "@/stores/usePlayerAppearancesStore";
import usePlayerStatesStore from "@/stores/usePlayerStatesStore";
import DefaultCharacterAppearance from "@/lib/DefaultCharacterAppearance";
import BillboardHealthBar from "./BillboardHealthBar";
import {
  getCharacterHeightScale,
  type PlayerAppearanceDefinition,
} from "@lorahworld/common/player";
import type { WorldId } from "@lorahworld/common/WorldDefinition";

/**
 * Fallback height above a character's feet for their overhead health bar,
 * for the classic rig (appearance height scale 1): the rig's head tops out
 * around y≈2.9 (head joint at 2.2 + the head sphere), so this clears the
 * default head. Only used (times the appearance's height scale) until the
 * rendered rig has been measured — the bar's real anchor comes from
 * {@link useOverheadAnchorHeight}, so tall hair and scaled-up heads push the
 * bar up instead of poking through it.
 */
export const PLAYER_HEALTH_BAR_HEIGHT = 3.15;

/** Gap between the measured top of a character's rig and their health bar. */
const HEALTH_BAR_CLEARANCE = 0.25;

/**
 * Height above a character's feet to float overhead UI at, measured from the
 * character's own rendered rig (hair style, head scale and height scale
 * included) — the same measure-what-was-drawn trick the headshot framing
 * uses. Measured right after mount, before the animation mixer's first tick
 * poses the rig, so the measurement reads the rest pose; a mid-session
 * appearance change (rare — appearances are join-time data) re-measures the
 * updated geometry. Falls back to the classic-rig constant scaled by the
 * appearance's height until a measurement lands.
 */
function useOverheadAnchorHeight(
  modelRef: RefObject<Group | null>,
  appearance: PlayerAppearanceDefinition,
): number {
  const [measuredTopY, setMeasuredTopY] = useState<number | null>(null);

  useLayoutEffect((): void => {
    const model: Group | null = modelRef.current;
    setMeasuredTopY(model ? measureCharacterModelTopY(model) : null);
  }, [modelRef, appearance]);

  if (measuredTopY === null) {
    return PLAYER_HEALTH_BAR_HEIGHT * getCharacterHeightScale(appearance);
  }
  return measuredTopY + HEALTH_BAR_CLEARANCE;
}

/**
 * The overhead health bar for a remote player, floating above their head.
 * Health arrives through the per-tick `playerStateUpdated` broadcasts and the
 * maximum comes from the server's public config; the bar renders once both
 * are known. (The controlled player reads their health off the HUD instead —
 * no bar over their own head.)
 */
function RemotePlayerHealthBar({
  uid,
  heightAboveBase,
}: {
  uid: string;
  heightAboveBase: number;
}): ReactElement | null {
  const health: number | undefined = usePlayerStatesStore(
    (state) => state.player_states[uid]?.health,
  );
  // The maximum rides on the same broadcast: it is per player, since the
  // Stamina stat scales it.
  const maxHealth: number | undefined = usePlayerStatesStore(
    (state) => state.player_states[uid]?.max_health,
  );

  if (typeof health !== "number" || typeof maxHealth !== "number") {
    return null;
  }
  return (
    <BillboardHealthBar
      health={health}
      maxHealth={maxHealth}
      heightAboveBase={heightAboveBase}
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
  const resolvedAppearance = appearance ?? DefaultCharacterAppearance;
  const overheadAnchorHeight: number = useOverheadAnchorHeight(
    modelRef,
    resolvedAppearance,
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
  // them, so mount time is spawn (or join) time — fade in right there. Their
  // body dissolves while they are dead (the server keeps broadcasting the
  // spot they fell) and materializes again where they respawn.
  const dead: boolean = usePlayerIsDead(uid);
  useCharacterOpacityFade(modelRef, !dead);

  return (
    <CharacterModel
      ref={modelRef}
      appearance={resolvedAppearance}
      heldItemTypeId={null}
    >
      <RemotePlayerHealthBar uid={uid} heightAboveBase={overheadAnchorHeight} />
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
