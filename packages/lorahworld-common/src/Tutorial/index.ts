// Tutorial — the shared world every new character starts in (while the
// server's TUTORIAL_WORLD setting is enabled): a hand-drawn vale of steps
// teaching the basics — walking, talking, jumping, gear, fighting — told
// as the start of a story (the Demon King has woken; the new character,
// who walked out of a rift, is armed, trained and sent out to conquer
// him), that ends in a rift out to the default world, never to be
// returned to.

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
export { tutorialAreaIds } from "./tutorial-areas";
export type { TutorialAreaId } from "./tutorial-areas";
export {
  getTutorialLayout,
  tutorialAreaAt,
  tutorialCellFloorCentre,
  tutorialNpcStates,
} from "./tutorial-layout";
export type { ITutorialLayout, ITutorialDummyPost, ITutorialNpcPost } from "./tutorial-layout";
export {
  VALLEY_SPINE,
  VALLEY_RIM_HEIGHT,
  VALLEY_WALL_RUN,
  VALLEY_CRAG_BAND,
  VALLEY_CRAG_HEIGHT,
  VALLEY_SPAWN_PLAZA,
  VALLEY_ENTRY_CELLS,
  VALLEY_POND,
  VALLEY_WATER_LEVEL,
  VALLEY_SQUARE,
  VALLEY_ROADS,
  VALLEY_BUILDINGS,
  VALLEY_LAMP_POSTS,
  VALLEY_TERRACE,
  VALLEY_TERRACE_STEPS,
  VALLEY_ARMOURY,
  VALLEY_TRAINING_YARD,
  VALLEY_DUMMY_POSTS,
  VALLEY_RIFT_PLAZA,
  VALLEY_RIFT_ANCHOR,
  VALLEY_AREAS,
  VALLEY_NPC_POSTS,
} from "./valley/valley-plan";
export type {
  IValleyBuilding,
  IValleyNpcPost,
  IValleyPad,
  IValleyRect,
  IValleySpinePoint,
} from "./valley/valley-plan";
export { valleyEdgeDistance } from "./valley/valley-spine";
export { valleyGroundHeight, valleyNaturalHeight, isTerraceTopVertex } from "./valley/valley-ground";
export { valleyColumnGround, valleyRestingCellY } from "./valley/valley-cells";
export { isValleyCragCell } from "./valley/valley-crags";
export { valleyBlocks, valleyChunkBlocks } from "./valley/valley-blocks";
export { valleySurfaceAt, isValleyRoadCell } from "./valley/valley-surface";
export {
  getTutorialTerrainGenerator,
  listTutorialTerrainGenerators,
} from "./tutorial-terrain-generator";
export { TUTORIAL_KIT } from "./tutorial-kit";
export { TUTORIAL_DUMMY_RESPAWN_SECONDS } from "./tutorial-training-yard";
export {
  tutorialStepIds,
  isTutorialStepId,
  RETIRED_TUTORIAL_STEP_IDS,
  TUTORIAL_GAMEPAD_TOKENS,
} from "./steps/TutorialStep";
export type {
  TutorialStepId,
  TTutorialStepGoal,
  ITutorialInstruction,
  TutorialGamepadToken,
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
