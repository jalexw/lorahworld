export {
  rigStyleIds,
  isRigStyleId,
  DEFAULT_RIG_STYLE_ID,
  RETIRED_RIG_STYLE_IDS,
  migrateRigStyleId,
} from "./RigStyleId";
export type { RigStyleId } from "./RigStyleId";
export type { RigProportions, ILimbSegmentRadii } from "./RigProportions";
export {
  RIG_STYLES,
  getRigProportions,
  listRigStyles,
  resolveRigStyleId,
  resolveRigProportions,
} from "./registry";
export type { TRigStyledAppearance } from "./registry";
export { CLASSIC_RIG } from "./styles/classic";
export { PETITE_RIG } from "./styles/petite";
export { CHIBI_RIG } from "./styles/chibi";
