import type { EquipmentLoadout } from "@lorahworld/common/Equipment";
import {
  createPlayerModelShape,
  getCharacterHeightScale,
  type PlayerAppearanceDefinition,
} from "@lorahworld/common/player";
import { getHeadWearableModel } from "./wearable-models";

/** Gap between the top of a character (hat included) and their health bar. */
export const RIG_HEALTH_BAR_CLEARANCE = 0.25 as const satisfies number;

/**
 * The highest point of what a dressed rig wears on its head, in head
 * space: the hat's top, or the bare head sphere's.
 */
export function getHeadSpaceTop(loadout: EquipmentLoadout | null): number {
  const worn = loadout?.head;
  const model = worn ? getHeadWearableModel(worn.item_type_id) : null;
  const headRadius = 0.7;
  return Math.max(headRadius, model?.top_y ?? 0);
}

/**
 * How high above a rig-wearing character's feet an overhead health bar
 * floats so it clears their head *and* their hat: the head joint of the
 * rig their appearance is drawn on, plus the hat's top scaled by the head
 * scales, all scaled by the height, plus the clearance. Arithmetic rather
 * than measured, for mobs whose look never changes. An `extraHeadSpaceTop`
 * lets a mob add its own head geometry (a goblin's horns).
 */
export function getDressedRigHealthBarHeight(
  appearance: PlayerAppearanceDefinition,
  loadout: EquipmentLoadout | null,
  extraHeadSpaceTop: number = 0,
): number {
  const shape = createPlayerModelShape(appearance);
  const headScale: number = shape.rig.head.scale * (appearance.headScale ?? 1);
  const headSpaceTop: number = Math.max(getHeadSpaceTop(loadout), extraHeadSpaceTop);
  return (
    (shape.head.y + headScale * headSpaceTop) *
      getCharacterHeightScale(appearance) +
    RIG_HEALTH_BAR_CLEARANCE
  );
}
