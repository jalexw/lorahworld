"use client";

import type { ReactElement } from "react";
import CharacterModel from "@/game/character/CharacterModel";
import { useCharacterAnimations } from "@/game/character/CharacterAnimations";
import useCharacterAnimationsController from "@/game/hooks/useCharacterAnimationsController";
import useCharacterRotationController from "@/game/hooks/useCharacterRotationController";
import useCharacterPositionController from "@/game/hooks/useCharacterPositionController";
import type Player from "@/lib/Player";
import useCharacterMovementReference from "@/game/hooks/useCharacterMovementReference";
import useCharacterOpacityFade from "@/game/hooks/useCharacterOpacityFade";
import { usePlayerIsDead } from "@/game/hooks/usePlayerAlive";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import usePhysicsEngine from "@/hooks/usePhysicsEngine";
import { useEquippedItem } from "@/stores/useInventoryStore";
import { usePlayerEquipment } from "@/stores/useEquipmentStore";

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
  // What this player wears, as the server last announced it (undefined
  // until then, when the rig falls back to the starter outfit)
  const equipment = usePlayerEquipment(uid);

  const { actions, heldItemCarryWeight } = useCharacterAnimations(
    modelRef,
    appearance,
  );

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
  // transparent right where they spawned; dissolve the body while they are
  // dead and materialize it again where they respawn.
  const dead: boolean = usePlayerIsDead(uid);
  useCharacterOpacityFade(modelRef, !dead);

  return (
    <CharacterModel
      ref={modelRef}
      appearance={appearance}
      heldItemTypeId={
        isLocalPlayer ? (equippedItem?.item_type_id ?? null) : null
      }
      equipment={equipment}
      heldItemCarryWeightRef={heldItemCarryWeight}
    />
  );
}
