import { Box3, Vector3, type Object3D } from "three";
import { CHARACTER_RIG_NAME } from "./character-rig-name";

/**
 * The highest point of a character model's rendered rig, as a height above
 * the character's feet (the model root's origin).
 *
 * Measured from the rig's actual geometry — hair style, head scale and
 * height scale included — rather than derived from rig constants, the same
 * way the headshot framing measures its subject. Only the named rig group is
 * measured, so scene nodes carried alongside it (the overhead health bar
 * this feeds, for one) never feed back into the measurement.
 *
 * The model root is only ever translated and yawed (the position/rotation
 * controllers), neither of which changes a world-space bounding box's height
 * above the model's origin, so measuring is safe whether or not the
 * controllers have placed the model yet.
 *
 * Returns null when the rig cannot be found or holds no measurable geometry.
 */
export function measureCharacterModelTopY(model: Object3D): number | null {
  const rig: Object3D | undefined = model.getObjectByName(CHARACTER_RIG_NAME);
  if (!rig) {
    return null;
  }
  model.updateWorldMatrix(true, true);
  const bounds = new Box3().setFromObject(rig);
  if (bounds.isEmpty()) {
    return null;
  }
  const modelWorldPosition: Vector3 = model.getWorldPosition(new Vector3());
  return bounds.max.y - modelWorldPosition.y;
}

export default measureCharacterModelTopY;
