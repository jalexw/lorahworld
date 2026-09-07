"use client";

import type { ReactElement } from "react";
import CharacterModel from "@/game/character/CharacterModel";
import { useCharacterAnimations } from "@/game/character/CharacterAnimations";
import useCharacterAnimationsController from "@/game/hooks/useCharacterAnimationsController";
import useCharacterRotationController from "@/game/hooks/useCharacterRotationController";
import useCharacterPositionController from "@/game/hooks/useCharacterPositionController";
import type Player from "@/lib/Player";
import useCharacterMovementReference from "@/game/hooks/useCharacterMovementReference";
import useCharacterSpawnFadeIn from "@/game/hooks/useCharacterSpawnFadeIn";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import usePhysicsEngine from "@/hooks/usePhysicsEngine";
import { useEquippedItem } from "@/stores/useInventoryStore";

interface PlayerRendererProps {
  player: Player;
}

export default function PlayerRenderer({
  player,
}: PlayerRendererProps): ReactElement {
  const { modelRef, uid, appearance } = player;
  const localPlayerUid = useActiveUserUid();
  const physicsEngine = usePhysicsEngine();
  const isLocalPlayer: boolean = uid === localPlayerUid;

  // The equipped hotbar item only tracks the local player's inventory; other
  // players' held items are not synced to this client (yet).
  const equippedItem = useEquippedItem();

  const { actions, heldItemCarryWeight } = useCharacterAnimations(modelRef);

  const movementRef = useCharacterMovementReference(uid);

  useCharacterAnimationsController({
    actions,
    movementRef,
    uid,
    isLocalPlayer,
    physicsEngine,
  });

  useCharacterRotationController({
    modelRef,
    movementRef,
    playerId: uid,
    isLocalPlayer,
    physicsEngine,
  });

  useCharacterPositionController({
    modelRef,
    movementRef,
    playerId: uid,
    isLocalPlayer,
    physicsEngine,
  });

  // PlayerRenderer only mounts once the player's spawn position is known
  // (SinglePlayerRenderer gates on it), so fade the character in from
  // transparent right where they spawned.
  useCharacterSpawnFadeIn(modelRef);

  return (
    <CharacterModel
      ref={modelRef}
      appearance={appearance}
      heldItemTypeId={
        isLocalPlayer ? (equippedItem?.item_type_id ?? null) : null
      }
      heldItemCarryWeightRef={heldItemCarryWeight}
    />
  );
}
