"use client";

import { useMemo, type ReactElement } from "react";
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
import HeldBowDrawContext from "@/game/items/bow/HeldBowDrawContext";
import HeldItemHolderContext, { type IHeldItemHolder } from "@/game/items/held-item-holder";
import createLocalHeldBowDrawSource from "@/game/archery/local-held-bow-draw-source";
import PlayerStatusEffectVisuals from "@/game/world/effects/status/PlayerStatusEffectVisuals";
import useShadowCasterRoot from "@/game/world/atmosphere/lights/useShadowCasterRoot";
import { characterContactShadowRadius, useContactShadow } from "@/game/world/contact-shadows";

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

  // The equipped hotbar item tracks the local player's own inventory at
  // once; other players' hands are drawn from the server's
  // playerHeldItemUpdated (MultiPlayerRenderer).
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
  // Throws a shadow when shadows are on (see world/atmosphere/lights)
  useShadowCasterRoot(modelRef);
  // ...and stands on a soft one of its own whether they are or not
  useContactShadow(modelRef, characterContactShadowRadius(appearance), !dead);

  // Whose hand the rig's held item is in (a fishing rod says where its tip is)
  const holder = useMemo((): IHeldItemHolder => ({ uid, view: "world" }), [uid]);

  // A bow in the local player's hand follows their draw: the string comes
  // back, an arrow sits on it, and the bow rights itself in the aim
  const bowDraw = useMemo(
    () => createLocalHeldBowDrawSource({ aimInThirdPerson: true }),
    [],
  );

  return (
    <HeldItemHolderContext.Provider value={holder}>
    <HeldBowDrawContext.Provider value={isLocalPlayer ? bowDraw : null}>
      <CharacterModel
        ref={modelRef}
        appearance={appearance}
        heldItemTypeId={
          isLocalPlayer ? (equippedItem?.item_type_id ?? null) : null
        }
        equipment={equipment}
        heldItemCarryWeightRef={heldItemCarryWeight}
      >
        {/* The buffs on them: a barrier's bubble, a lumen's light… */}
        <PlayerStatusEffectVisuals uid={uid} appearance={appearance} />
      </CharacterModel>
    </HeldBowDrawContext.Provider>
    </HeldItemHolderContext.Provider>
  );
}
