import { createPlayerAppearanceDefinitionSchema, createUsernameSchema } from "./player";
export function createJoinGameRequestSchema(z) {
    return z.object({
        type: z.string().refine((s) => s === 'join'),
        username: createUsernameSchema(z),
        appearance: createPlayerAppearanceDefinitionSchema(z).optional()
    }).required({
        type: true,
        username: true,
    }).strict();
}
//# sourceMappingURL=JoinGameRequest.js.map