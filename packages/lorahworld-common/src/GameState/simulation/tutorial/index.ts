// The tutorial world's steps: its training dummies, its rift out and every
// player's place in the tutorial (see @/Tutorial).

export type {
  TTutorialLogEntry,
  TTutorialProgressLogEntry,
  TTutorialMessageLogEntry,
} from "./tutorial-log";
export {
  advanceTutorial,
  tutorialLayoutForState,
  describeTutorialRiftReminder,
  TUTORIAL_RIFT_REMINDER_SECONDS,
  type IAdvanceTutorialOpts,
} from "./advance-tutorial";
export {
  tendTutorialDummies,
  isTutorialCellStreamed,
  TUTORIAL_DUMMY_RESPAWN_SECONDS,
} from "./tutorial-dummies";
export { raiseTutorialRiftIfDue } from "./tutorial-rift";
export { mayLeaveThroughTutorialRift } from "./tutorial-rift-access";
export {
  advancePlayerTutorial,
  creditTutorialDefeat,
  grantTutorialItems,
  type ITutorialStepsOpts,
} from "./tutorial-steps";
export { finishTutorialStepThrough } from "./tutorial-finish-through";
export {
  startPlayerTutorial,
  forgetPlayerTutorial,
  tutorialProgressOf,
} from "./tutorial-players";
