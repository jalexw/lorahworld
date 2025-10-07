import type { z as zod } from "zod";
export declare function createJoinGameRequestSchema(z: typeof zod): zod.ZodObject<{
    type: zod.ZodEffects<zod.ZodString, "join", string>;
    username: zod.ZodString;
    appearance: zod.ZodObject<{
        skinColor: zod.ZodOptional<zod.ZodString>;
        hairColor: zod.ZodOptional<zod.ZodString>;
        eyeColor: zod.ZodOptional<zod.ZodString>;
        bodyScale: zod.ZodOptional<zod.ZodDefault<zod.ZodNumber>>;
        headScale: zod.ZodOptional<zod.ZodDefault<zod.ZodNumber>>;
        eyeSize: zod.ZodOptional<zod.ZodDefault<zod.ZodNumber>>;
        eyeType: zod.ZodOptional<zod.ZodEffects<zod.ZodString, "round" | "oval" | "star", string>>;
        hairStyle: zod.ZodOptional<zod.ZodEffects<zod.ZodString, "short" | "long" | "curly" | "spiky" | "bald", string>>;
        shirtColor: zod.ZodOptional<zod.ZodString>;
        pantsColor: zod.ZodOptional<zod.ZodString>;
        shoeColor: zod.ZodOptional<zod.ZodString>;
        hasGlasses: zod.ZodOptional<zod.ZodBoolean>;
    }, "strict", zod.ZodTypeAny, {
        skinColor?: string | undefined;
        hairColor?: string | undefined;
        eyeColor?: string | undefined;
        bodyScale?: number | undefined;
        headScale?: number | undefined;
        eyeSize?: number | undefined;
        eyeType?: "round" | "oval" | "star" | undefined;
        hairStyle?: "short" | "long" | "curly" | "spiky" | "bald" | undefined;
        shirtColor?: string | undefined;
        pantsColor?: string | undefined;
        shoeColor?: string | undefined;
        hasGlasses?: boolean | undefined;
    }, {
        skinColor?: string | undefined;
        hairColor?: string | undefined;
        eyeColor?: string | undefined;
        bodyScale?: number | undefined;
        headScale?: number | undefined;
        eyeSize?: number | undefined;
        eyeType?: string | undefined;
        hairStyle?: string | undefined;
        shirtColor?: string | undefined;
        pantsColor?: string | undefined;
        shoeColor?: string | undefined;
        hasGlasses?: boolean | undefined;
    }>;
    game_server_url: zod.ZodString;
}, "strict", zod.ZodTypeAny, {
    type: "join";
    username: string;
    appearance: {
        skinColor?: string | undefined;
        hairColor?: string | undefined;
        eyeColor?: string | undefined;
        bodyScale?: number | undefined;
        headScale?: number | undefined;
        eyeSize?: number | undefined;
        eyeType?: "round" | "oval" | "star" | undefined;
        hairStyle?: "short" | "long" | "curly" | "spiky" | "bald" | undefined;
        shirtColor?: string | undefined;
        pantsColor?: string | undefined;
        shoeColor?: string | undefined;
        hasGlasses?: boolean | undefined;
    };
    game_server_url: string;
}, {
    type: string;
    username: string;
    appearance: {
        skinColor?: string | undefined;
        hairColor?: string | undefined;
        eyeColor?: string | undefined;
        bodyScale?: number | undefined;
        headScale?: number | undefined;
        eyeSize?: number | undefined;
        eyeType?: string | undefined;
        hairStyle?: string | undefined;
        shirtColor?: string | undefined;
        pantsColor?: string | undefined;
        shoeColor?: string | undefined;
        hasGlasses?: boolean | undefined;
    };
    game_server_url: string;
}>;
export type JoinGameRequest = zod.infer<ReturnType<typeof createJoinGameRequestSchema>>;
export declare function createAnnouncePlayerJoinedEvent(z: typeof zod): zod.ZodObject<{
    username: zod.ZodString;
    appearance: zod.ZodObject<{
        skinColor: zod.ZodOptional<zod.ZodString>;
        hairColor: zod.ZodOptional<zod.ZodString>;
        eyeColor: zod.ZodOptional<zod.ZodString>;
        bodyScale: zod.ZodOptional<zod.ZodDefault<zod.ZodNumber>>;
        headScale: zod.ZodOptional<zod.ZodDefault<zod.ZodNumber>>;
        eyeSize: zod.ZodOptional<zod.ZodDefault<zod.ZodNumber>>;
        eyeType: zod.ZodOptional<zod.ZodEffects<zod.ZodString, "round" | "oval" | "star", string>>;
        hairStyle: zod.ZodOptional<zod.ZodEffects<zod.ZodString, "short" | "long" | "curly" | "spiky" | "bald", string>>;
        shirtColor: zod.ZodOptional<zod.ZodString>;
        pantsColor: zod.ZodOptional<zod.ZodString>;
        shoeColor: zod.ZodOptional<zod.ZodString>;
        hasGlasses: zod.ZodOptional<zod.ZodBoolean>;
    }, "strict", zod.ZodTypeAny, {
        skinColor?: string | undefined;
        hairColor?: string | undefined;
        eyeColor?: string | undefined;
        bodyScale?: number | undefined;
        headScale?: number | undefined;
        eyeSize?: number | undefined;
        eyeType?: "round" | "oval" | "star" | undefined;
        hairStyle?: "short" | "long" | "curly" | "spiky" | "bald" | undefined;
        shirtColor?: string | undefined;
        pantsColor?: string | undefined;
        shoeColor?: string | undefined;
        hasGlasses?: boolean | undefined;
    }, {
        skinColor?: string | undefined;
        hairColor?: string | undefined;
        eyeColor?: string | undefined;
        bodyScale?: number | undefined;
        headScale?: number | undefined;
        eyeSize?: number | undefined;
        eyeType?: string | undefined;
        hairStyle?: string | undefined;
        shirtColor?: string | undefined;
        pantsColor?: string | undefined;
        shoeColor?: string | undefined;
        hasGlasses?: boolean | undefined;
    }>;
    spawn_location: zod.ZodTuple<[zod.ZodNumber, zod.ZodNumber, zod.ZodNumber], null>;
}, "strict", zod.ZodTypeAny, {
    username: string;
    appearance: {
        skinColor?: string | undefined;
        hairColor?: string | undefined;
        eyeColor?: string | undefined;
        bodyScale?: number | undefined;
        headScale?: number | undefined;
        eyeSize?: number | undefined;
        eyeType?: "round" | "oval" | "star" | undefined;
        hairStyle?: "short" | "long" | "curly" | "spiky" | "bald" | undefined;
        shirtColor?: string | undefined;
        pantsColor?: string | undefined;
        shoeColor?: string | undefined;
        hasGlasses?: boolean | undefined;
    };
    spawn_location: [number, number, number];
}, {
    username: string;
    appearance: {
        skinColor?: string | undefined;
        hairColor?: string | undefined;
        eyeColor?: string | undefined;
        bodyScale?: number | undefined;
        headScale?: number | undefined;
        eyeSize?: number | undefined;
        eyeType?: string | undefined;
        hairStyle?: string | undefined;
        shirtColor?: string | undefined;
        pantsColor?: string | undefined;
        shoeColor?: string | undefined;
        hasGlasses?: boolean | undefined;
    };
    spawn_location: [number, number, number];
}>;
export type AnnouncePlayerJoinedEvent = zod.infer<ReturnType<typeof createAnnouncePlayerJoinedEvent>>;
