// tutorial-log.ts
//
// What the tutorial steps record for the tick pipeline (drained like the
// dungeon log): a player's place in the tutorial changing (for the
// broadcast to tell them), and lines for one player's chat.

/** A player finished a step, or knocked a dummy down towards one. */
export type TTutorialProgressLogEntry = {
  kind: "tutorialProgress";
  uid: string;
};

/** A line for one player's chat, from the tutorial itself. */
export type TTutorialMessageLogEntry = {
  kind: "tutorialMessage";
  uid: string;
  message: string;
};

export type TTutorialLogEntry = TTutorialProgressLogEntry | TTutorialMessageLogEntry;
