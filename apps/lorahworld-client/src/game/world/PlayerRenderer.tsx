"use client";

import type { ReactElement } from "react";
import CharacterModel from "@/game/character/CharacterModel";
import { useCharacterAnimations } from "@/game/character/CharacterAnimations";
import useCharacterAnimationsController from "@/game/hooks/useCharacterAnimationsController";
import useCharacterRotationController from "@/game/hooks/useCharacterRotationController";
import useCharacterPositionController from "@/game/hooks/useCharacterPositionController";
import type Player from "@/lib/Player";
import useCharacterMovementReference from "@/game/hooks/useCharacterMovementReference";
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

  // The equipped hotbar item only tracks the local player's inventory; other
  // players' held items are not synced to this client (yet).
  const equippedItem = useEquippedItem();
  const isLocalPlayer: boolean = uid === localPlayerUid;

  const { actions } = useCharacterAnimations(modelRef);

  const movementRef = useCharacterMovementReference(uid);

  useCharacterAnimationsController({
    actions,
    movementRef,
    uid,
  });

  useCharacterRotationController({
    modelRef,
    movementRef,
  });

  useCharacterPositionController({
    modelRef,
    movementRef,
    playerId: uid,
    isLocalPlayer,
    physicsEngine,
  });

  return (
    <CharacterModel
      ref={modelRef}
      appearance={appearance}
      heldItemTypeId={isLocalPlayer ? (equippedItem?.item_type_id ?? null) : null}
    />
  );
}
