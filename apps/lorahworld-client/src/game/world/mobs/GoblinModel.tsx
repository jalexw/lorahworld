"use client";

import { useRef, type ReactElement } from "react";
import type { Group } from "three";
import {
  GOBLIN_APPEARANCE,
  getMobEquipmentLoadout,
  getMobTypeDefinition,
} from "@lorahworld/common/Combat";
import CharacterModel from "@/game/character/CharacterModel";
import type { MobModelProps } from "./MobModelProps";
import GoblinHorns from "./GoblinHorns";
import MobRigAnimator from "./MobRigAnimator";

export { GOBLIN_HEALTH_BAR_HEIGHT } from "./goblin-rig";

/**
 * A goblin: the player character rig itself, dressed by `GOBLIN_APPEARANCE`
 * (short, green-skinned, cat-eyed, bald) in the mob type's equipment (a
 * leather tunic, bare feet) and wearing a pair of horns. Stands with its feet at the origin facing +z, like every
 * mob model, and the mob renderer turns and moves the group around it. In
 * the game scene it walks and runs with the character's own animation
 * clips; the head flashes when it takes damage.
 */
export default function GoblinModel({
  bodyMaterialRef,
  movementRef,
}: MobModelProps): ReactElement {
  const modelRef = useRef<Group | null>(null);

  return (
    <>
      <CharacterModel
        ref={modelRef}
        appearance={GOBLIN_APPEARANCE}
        equipment={getMobEquipmentLoadout(getMobTypeDefinition("goblin"))}
        heldItemTypeId={null}
        headAccessory={<GoblinHorns />}
        headMaterialRef={bodyMaterialRef}
      />
      {movementRef && (
        <MobRigAnimator
          modelRef={modelRef}
          movementRef={movementRef}
          appearance={GOBLIN_APPEARANCE}
        />
      )}
    </>
  );
}
