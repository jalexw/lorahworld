import type { z as zod } from "zod";
import { createWorldIdSchema } from "@/WorldDefinition";
import { tutorialStepIds } from "@/Tutorial/steps/TutorialStep";

/**
 * A player's place in the tutorial — sent only to them, only in the
 * tutorial world: as they arrive, and whenever they finish a step or knock
 * down a training dummy towards one. The client's tutorial panel shows the
 * step (its title and directions come from the tutorial step registry,
 * `@lorahworld/common/Tutorial`) and, for a step that asks for dummies to be
 * knocked down, how many they have.
 */
export function createAnnounceTutorialStatusEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("tutorialStatus"),
      world: createWorldIdSchema(z),
      step_id: z.enum(tutorialStepIds),
      defeated: z.number().int().nonnegative(),
      server_tick: z.number().nonnegative().int(),
      server_timestamp: z.number().nonnegative(),
    })
    .strict();
}

export type AnnounceTutorialStatusEvent = zod.infer<
  ReturnType<typeof createAnnounceTutorialStatusEventSchema>
>;
