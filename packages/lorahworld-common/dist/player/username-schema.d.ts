import type { z as zod } from "zod";
export declare function createUsernameSchema(z: typeof zod): zod.ZodString;
export default createUsernameSchema;
export type Username = zod.infer<ReturnType<typeof createUsernameSchema>>;
