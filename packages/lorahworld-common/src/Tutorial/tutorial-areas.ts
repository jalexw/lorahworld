// tutorial-areas.ts
//
// The stretches of the tutorial vale a `reach` step sends a player to (see
// `valley/valley-plan.ts`'s `VALLEY_AREAS` for where they lie).

export const tutorialAreaIds = ["village_square", "terrace", "armoury"] as const satisfies readonly string[];

export type TutorialAreaId = (typeof tutorialAreaIds)[number];
