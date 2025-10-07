import { createPlayerAppearanceDefinitionSchema, createUsernameSchema } from "./player";
export function createJoinGameRequestSchema(z) {
    return z.object({
        type: z.string().refine((s) => s === 'join'),
        username: createUsernameSchema(z),
        appearance: createPlayerAppearanceDefinitionSchema(z),
        game_server_url: z.string().url().max(255)
    }).required({
        type: true,
        username: true,
        appearance: true,
        game_server_url: true
    }).strict();
}
export function createAnnouncePlayerJoinedEvent(z) {
    const positionSchema = z.tuple([z.number(), z.number(), z.number()]);
    return z.object({
        username: z.string(),
        spawn_location: positionSchema,
        appearance: createPlayerAppearanceDefinitionSchema(z),
    }).required({
        spawn_location: true,
        username: true,
        appearance: true
    }).strict();
}
//# sourceMappingURL=JoinGameRequest.js.map