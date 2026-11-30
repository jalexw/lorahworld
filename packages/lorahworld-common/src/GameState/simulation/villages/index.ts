// Villages (see @/Villages), server-side: the villages of a world near a
// point, their people posted as NPCs while players are about, and the
// ground the rifts keep away from.

export { listVillagesNear, distanceToVillage, type IWorldVillage } from "./world-villages";
export {
  VILLAGE_RIFT_MARGIN,
  riftColumnsAllowedNear,
  isInVillage,
  type TRiftColumnAllowed,
} from "./village-rift-exclusion";
export {
  VILLAGE_RESIDENT_CHECK_INTERVAL_SECONDS,
  VILLAGE_RESIDENT_RADIUS,
  VILLAGE_RESIDENT_DISMISS_RADIUS,
  postVillageResidentsIfDue,
  type IVillageResidentsOpts,
} from "./village-residents-step";
