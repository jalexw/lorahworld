import type { z as zod } from "zod";

export function createClientControlsInputSchema(z: typeof zod) {
  return z.object({

  })
}

export type ClientControlsInput = zod.infer<ReturnType<typeof createClientControlsInputSchema>>
