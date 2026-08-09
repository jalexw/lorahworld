import type { RefObject } from "react";
import type { MeshStandardMaterial } from "three";

/**
 * The props every mob model component takes. Mob models are pure geometry:
 * they draw the mob standing at the origin with its base on the ground (the
 * server's mob position convention) and facing +z, and know nothing about the
 * mob's state.
 */
export interface MobModelProps {
  /**
   * The body's material, exposed so the mob renderer can tint it red while
   * the mob flashes from taking damage. Omitted where nothing flashes the
   * model — the wiki's previews, for instance.
   */
  bodyMaterialRef?: RefObject<MeshStandardMaterial | null>;
}

export default MobModelProps;
