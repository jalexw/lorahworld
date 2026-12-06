// Ordering for the render loop's `useFrame` callbacks.
//
// React Three Fiber runs its frame subscribers sorted by priority ascending,
// and falls back to subscription order for equal priorities. Subscription
// order is mount order, which is not stable here: the character only mounts
// once the server announces its spawn (see `usePlayerHasSpawned`), several
// seconds after the camera mounts. Relying on it means the camera reads the
// character's *previous* frame position and the two drift apart by one frame
// of movement — the jitter shows up as the character stuttering against the
// world. Explicit priorities pin the order regardless of mount timing.
//
// Every priority here but the last must stay <= 0: R3F disables its
// automatic render as soon as any subscriber registers a priority above 0,
// on the assumption that the app has taken over rendering itself — which is
// exactly, and only, what `RENDER_FRAME_PRIORITY`'s one subscriber does.

/**
 * A gamepad is polled before anything else (the Gamepad API has no events
 * for its buttons or sticks): this frame's stick push and look turn are in
 * place before the input loop reads them, never a frame late.
 */
export const GAMEPAD_FRAME_PRIORITY = -3 as const satisfies number;

/**
 * The input loop runs next: it samples the keyboard, emits this frame's
 * fixed physics steps and advances the local prediction, so the character
 * transform written next is this frame's, never last frame's.
 */
export const INPUT_FRAME_PRIORITY = -2 as const satisfies number;

/**
 * Character transforms (position, rotation) are written next, so anything
 * reading a character's world transform this frame sees the current value.
 * The animation mixer poses the rig here too, so whatever poses it further
 * at the default priority — the held item's carry pose taking back the
 * arm's swing, a skirt following the legs — builds on this frame's clip.
 */
export const CHARACTER_TRANSFORM_FRAME_PRIORITY = -1 as const satisfies number;

/**
 * The atmosphere frame (`world/atmosphere/atmosphere-frame.ts`) is resolved
 * after the characters move and before anything that reads it — the sky,
 * the lights, the weather, the ambience — draws this frame. It reads the
 * camera's position from the frame before (the camera runs next), which a
 * ground or roof probe never notices.
 */
export const ATMOSPHERE_FRAME_PRIORITY = -0.5 as const satisfies number;

/**
 * The camera follows the controlled character's rendered model, so it must
 * run after the character transforms have been written for this frame.
 */
export const CAMERA_FRAME_PRIORITY = 0 as const satisfies number;

/**
 * The frame's render, when something draws it in react-three-fiber's place:
 * the bloom (`bloom/BloomEffect.tsx`), which renders the scene and then its
 * own passes over the finished frame. The only priority above 0 — at most
 * one subscriber may hold it, and it must draw the scene itself. After
 * everything else, as the automatic render would have been.
 */
export const RENDER_FRAME_PRIORITY = 1 as const satisfies number;
