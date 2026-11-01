// tutorial-training-yard.ts
//
// The training yard's tuning: how long a knocked-down training dummy's post
// stands empty before a fresh one is stood up on it (see the simulation's
// `tutorial/tutorial-dummies.ts`, and the wiki's mob page).

/** How long a knocked-down dummy's post stands empty. */
export const TUTORIAL_DUMMY_RESPAWN_SECONDS = 4 as const satisfies number;
