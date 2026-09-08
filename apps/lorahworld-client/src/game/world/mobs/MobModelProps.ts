import type { RefObject } from "react";
import type { MeshStandardMaterial } from "three";
import type { ICharacterMovementSnapshot } from "@/game/hooks/useCharacterAnimationsController";

/**
 * The props every mob model component takes. Mob models are pure geometry:
 * they draw the mob standing at the origin with its base on the ground (the
 * server's mob position convention) and facing +z, and know nothing about the
 * mob's state — except, for models that animate with movement, the latest
 * velocity handed over through a ref.
 */
export interface MobModelProps {
  /**
   * The body's material, exposed so the mob renderer can tint it red while
   * the mob flashes from taking damage. Omitted where nothing flashes the
   * model — the wiki's previews, for instance.
   */
  bodyMaterialRef?: RefObject<MeshStandardMaterial | null>;
  /**
   * The mob's latest server snapshot (position + velocity), read from the
   * frame loop by models that pick an animation from how fast the mob is
   * moving — the goblin walks and runs with the character rig's clips.
   * Omitted where nothing moves — the wiki's previews stand still.
   */
  movementRef?: RefObject<ICharacterMovementSnapshot | null>;
}

export default MobModelProps;
