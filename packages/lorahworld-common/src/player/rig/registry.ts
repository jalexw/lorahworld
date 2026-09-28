import type { RigProportions } from "./RigProportions";
import { DEFAULT_RIG_STYLE_ID, isRigStyleId, type RigStyleId } from "./RigStyleId";
import { CLASSIC_RIG } from "./styles/classic";
import { PETITE_RIG } from "./styles/petite";
import { CHIBI_RIG } from "./styles/chibi";
import { PLUSH_RIG } from "./styles/plush";

/** Every rig style, keyed by id; an id without proportions is a type error. */
export const RIG_STYLES: Record<RigStyleId, RigProportions> = {
  classic: CLASSIC_RIG,
  petite: PETITE_RIG,
  chibi: CHIBI_RIG,
  plush: PLUSH_RIG,
};

export function getRigProportions(rig_style_id: RigStyleId): RigProportions {
  const proportions = RIG_STYLES[rig_style_id];
  if (!proportions) {
    throw new Error(`Unknown rig style: '${String(rig_style_id)}'`);
  }
  return proportions;
}

export function listRigStyles(): readonly RigProportions[] {
  return Object.values(RIG_STYLES);
}

/**
 * The slice of an appearance that decides which rig it is drawn on. Callers
 * may hand in a full appearance, a partial one, or nothing (which resolves
 * to the default rig). (The neighbouring optional keys are listed so an
 * appearance object that happens to name none of them — a saved character
 * from before rig styles — still overlaps this type.)
 */
export type TRigStyledAppearance =
  | {
      rigStyle?: string | undefined;
      bodyType?: string | undefined;
      height?: number | undefined;
    }
  | null
  | undefined;

/**
 * The rig style an appearance is drawn on: its `rigStyle` when that is a
 * known id, otherwise the default (appearances saved before rig styles
 * existed, or naming a style that no longer exists, keep the classic rig).
 */
export function resolveRigStyleId(appearance: TRigStyledAppearance): RigStyleId {
  const rigStyle: string | undefined = appearance?.rigStyle;
  return isRigStyleId(rigStyle) ? rigStyle : DEFAULT_RIG_STYLE_ID;
}

/** The proportions an appearance is drawn with. */
export function resolveRigProportions(
  appearance: TRigStyledAppearance,
): RigProportions {
  return getRigProportions(resolveRigStyleId(appearance));
}
