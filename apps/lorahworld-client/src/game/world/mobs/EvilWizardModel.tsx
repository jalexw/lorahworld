"use client";

import { useRef, type ReactElement } from "react";
import type { Group } from "three";
import {
  EVIL_WIZARD_APPEARANCE,
  getMobEquipmentLoadout,
  getMobTypeDefinition,
} from "@lorahworld/common/Combat";
import CharacterModel from "@/game/character/CharacterModel";
import type { MobModelProps } from "./MobModelProps";
import MobRigAnimator from "./MobRigAnimator";

export { EVIL_WIZARD_HEALTH_BAR_HEIGHT } from "./wizard-rig";

/**
 * An evil wizard: the player character rig dressed by
 * `EVIL_WIZARD_APPEARANCE` (tall, gaunt, white-maned) in the mob type's
 * equipment — purple robes and a pointed `wizard_hat`, worn through the
 * same equipment system a player dresses with — and gripping the staff its
 * ranged attack fires from (the mob type's `held_item_type_id`, the same
 * held-item model a player carries). Stands with its feet at the origin facing +z like every
 * mob model; in the game scene it idles, walks and runs with the
 * character's own clips and keeps the staff out in front while it does,
 * and its head flashes when it takes damage.
 */
export default function EvilWizardModel({
  bodyMaterialRef,
  movementRef,
}: MobModelProps): ReactElement {
  const modelRef = useRef<Group | null>(null);
  const heldItemCarryWeightRef = useRef<number>(1);
  const definition = getMobTypeDefinition("evil_wizard");
  const heldItemTypeId = definition.held_item_type_id ?? null;

  return (
    <>
      <CharacterModel
        ref={modelRef}
        appearance={EVIL_WIZARD_APPEARANCE}
        equipment={getMobEquipmentLoadout(definition)}
        heldItemTypeId={heldItemTypeId}
        heldItemCarryWeightRef={heldItemCarryWeightRef}
        headMaterialRef={bodyMaterialRef}
      />
      {movementRef && (
        <MobRigAnimator
          modelRef={modelRef}
          movementRef={movementRef}
          appearance={EVIL_WIZARD_APPEARANCE}
          heldItemCarryWeightRef={heldItemCarryWeightRef}
        />
      )}
    </>
  );
}
