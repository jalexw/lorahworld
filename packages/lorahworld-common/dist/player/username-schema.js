const MIN_USERNAME_LENGTH = 3;
const MAX_USERNAME_LENGTH = 32;
export function createUsernameSchema(z) {
    return z.string()
        .min(MIN_USERNAME_LENGTH, `Username must be at least ${MIN_USERNAME_LENGTH} letters long!`)
        .max(MAX_USERNAME_LENGTH, `Username must be at most ${MAX_USERNAME_LENGTH} letters long!`);
}
export default createUsernameSchema;
//# sourceMappingURL=username-schema.js.map