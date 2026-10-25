// The bird kind registry (see `BirdKind.ts`).

export { BIRD_KIND_IDS } from "./BirdKind";
export type {
  BirdActivity,
  BirdGround,
  BirdKindId,
  BirdSilhouette,
  IBirdFlight,
  IBirdKindDefinition,
  IBirdLook,
} from "./BirdKind";
export {
  BIRD_KIND_DEFINITIONS,
  birdKindWeight,
  getBirdKindDefinition,
  listBirdKindDefinitions,
  pickBirdKind,
} from "./registry";
export type { IBirdKindChoice } from "./registry";
