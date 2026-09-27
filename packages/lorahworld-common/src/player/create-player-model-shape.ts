import { PlayerModelShape } from "./PlayerModelShape";
import { resolveRigStyleId } from "./rig/registry";
import { isBodyType } from "./valid-body-types";

/**
 * The slice of an appearance the rig's shape depends on: which rig style
 * it is drawn on and its body type. Callers can hand in a full appearance,
 * a partial one, or nothing at all (an appearance the server never
 * received resolves to the default rig).
 */
export type TRigShapedAppearance =
  | { rigStyle?: string | undefined; bodyType?: string | undefined }
  | null
  | undefined;

/**
 * The rest-pose rig an appearance is drawn with, in rig units (before the
 * appearance's height scale). Both sides derive every body-anchored
 * measurement from this one shape, so the body the server simulates is the
 * body the client draws by construction.
 */
export function createPlayerModelShape(
  appearance: TRigShapedAppearance,
): PlayerModelShape {
  const bodyType: string | undefined = appearance?.bodyType;
  return new PlayerModelShape({
    rigStyle: resolveRigStyleId(appearance),
    ...(isBodyType(bodyType) ? { bodyType } : {}),
  });
}

export default createPlayerModelShape;
