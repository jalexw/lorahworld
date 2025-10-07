import type { z as zod } from "zod";

export function createPlayerMovementEventSchema(z: typeof zod) {
  const positionSchema = z.tuple([z.number(), z.number(), z.number()]);

  return z.object({
    username: z.string(),
    position: positionSchema,
    velocity: positionSchema,
    animation: z.string(),
    timestamp: z.number(),
  }).required({
    username: true,
    position: true,
    velocity: true,
    timestamp: true
  }).strict();
}

export type PlayerMovementEvent = zod.infer<ReturnType<typeof createPlayerMovementEventSchema>>;
