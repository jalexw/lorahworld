// Tutorial — the shared world every new character starts in (while the
// server's TUTORIAL_WORLD setting is enabled): a hand-drawn vale of steps
// teaching the basics — walking, jumping, gear, fighting — that ends in a
// rift out to the default world, never to be returned to.

export {
  TUTORIAL_WORLD_ID,
  TUTORIAL_WORLD_NAME,
  TUTORIAL_TERRAIN_GENERATOR_ID,
  TUTORIAL_WORLD_ROW_SETTINGS,
  isTutorialWorldId,
} from "./tutorial-world";
export type { ITutorialWorldRowSettings } from "./tutorial-world";
export {
  TUTORIAL_SETTINGS,
  DEFAULT_TUTORIAL_SETTING,
  isValidTutorialSetting,
} from "./tutorial-setting";
export type { TutorialSetting } from "./tutorial-setting";
export {
  CHARACTER_TUTORIAL_STATUSES,
  isCharacterTutorialStatus,
  createCharacterTutorialStatusSchema,
  hasLeftTutorial,
} from "./character-tutorial-status";
export type {
  CharacterTutorialStatus,
  CharacterTutorialOutcome,
} from "./character-tutorial-status";
export {
  TUTORIAL_MAP,
  TUTORIAL_MAP_LEGEND,
  TUTORIAL_AREAS,
  TUTORIAL_WALL_HEIGHT,
  tutorialAreaIds,
} from "./tutorial-map";
export type { TutorialAreaId } from "./tutorial-map";
export {
  getTutorialLayout,
  parseTutorialMap,
  tutorialAreaAt,
  TUTORIAL_FLOOR_TERRAIN_TYPE,
} from "./tutorial-layout";
export { TUTORIAL_TREE_TRUNK_HEIGHT } from "./tutorial-tree";
export type { ITutorialLayout } from "./tutorial-layout";
export {
  getTutorialTerrainGenerator,
  listTutorialTerrainGenerators,
} from "./tutorial-terrain-generator";
export { TUTORIAL_KIT } from "./tutorial-kit";
export { TUTORIAL_DUMMY_RESPAWN_SECONDS } from "./tutorial-training-yard";
export { tutorialStepIds, isTutorialStepId } from "./steps/TutorialStep";
export type {
  TutorialStepId,
  TTutorialStepGoal,
  ITutorialInstruction,
  ITutorialGrantedItem,
  ITutorialStepDefinition,
} from "./steps/TutorialStep";
export {
  TUTORIAL_STEPS,
  FIRST_TUTORIAL_STEP_ID,
  getTutorialStepDefinition,
  tutorialStepIndex,
  nextTutorialStepId,
} from "./steps/registry";
export { TUTORIAL_DUMMIES_TO_DEFEAT } from "./steps/fight";
export { createTutorialProgressSchema, createTutorialProgress } from "./TutorialProgress";
export type { TutorialProgress } from "./TutorialProgress";
export { createTutorialStateSchema, createTutorialState } from "./TutorialState";
export type { TutorialState } from "./TutorialState";
