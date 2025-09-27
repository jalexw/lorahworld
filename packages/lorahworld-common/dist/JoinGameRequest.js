import { createPlayerAppearanceDefinitionSchema, createUsernameSchema } from "./player";
export function createJoinGameRequestSchema(z) {
    return z.object({
        type: z.string().refine((s) => s === 'join'),
        username: createUsernameSchema(z),
        appearance: createPlayerAppearanceDefinitionSchema(z)
    }).required({
        type: true,
        username: true,
        appearance: true
    }).strict();
}
//# sourceMappingURL=JoinGameRequest.js.map