import type { EquipmentLoadout } from "./EquipmentLoadout";
import { getWornItemColor } from "./wearables";

/**
 * The colours the rig's body parts are painted from a loadout: the torso
 * and upper arms from what is worn on the torso, the pelvis and legs from
 * the legs, the shoes from the feet. Null means bare — the client draws
 * skin there (and no shoes at all). Head wear is geometry rather than
 * paint, so it is not part of this.
 */
export interface IOutfitColors {
  readonly shirt: string | null;
  readonly pants: string | null;
  readonly shoes: string | null;
}

export function resolveOutfitColors(loadout: EquipmentLoadout): IOutfitColors {
  return {
    shirt: loadout.torso ? getWornItemColor(loadout.torso) : null,
    pants: loadout.legs ? getWornItemColor(loadout.legs) : null,
    shoes: loadout.feet ? getWornItemColor(loadout.feet) : null,
  };
}
