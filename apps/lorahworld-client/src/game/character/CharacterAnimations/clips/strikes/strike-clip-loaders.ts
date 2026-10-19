import type { AnimationClipConfig } from "../../AnimationClipConfig";

/**
 * The melee strikes' own clips — the sword's slash and its techniques, the
 * battleaxe's cleave and its techniques — each loaded lazily like the rest
 * (spread into `CHARACTER_ANIMATION_CLIP_LOADERS`). Which strike plays
 * which is `game/combat/strike-animations.ts`. Each was posed against the
 * classic rig with the weapon's grip in hand and is checked on every build
 * by `strike-animations.test.ts`: the weapon never through its bearer.
 */
export const STRIKE_CLIP_LOADERS = {
  sword_slash: async (): Promise<AnimationClipConfig<"sword_slash">> =>
    (await import("./sword-slash")).default,
  sword_thrust: async (): Promise<AnimationClipConfig<"sword_thrust">> =>
    (await import("./sword-thrust")).default,
  sword_crushing_blow: async (): Promise<AnimationClipConfig<"sword_crushing_blow">> =>
    (await import("./sword-crushing-blow")).default,
  sword_whirlwind: async (): Promise<AnimationClipConfig<"sword_whirlwind">> =>
    (await import("./sword-whirlwind")).default,
  axe_cleave: async (): Promise<AnimationClipConfig<"axe_cleave">> =>
    (await import("./axe-cleave")).default,
  axe_reaping_sweep: async (): Promise<AnimationClipConfig<"axe_reaping_sweep">> =>
    (await import("./axe-reaping-sweep")).default,
  axe_sunder: async (): Promise<AnimationClipConfig<"axe_sunder">> =>
    (await import("./axe-sunder")).default,
  axe_earthshaker: async (): Promise<AnimationClipConfig<"axe_earthshaker">> =>
    (await import("./axe-earthshaker")).default,
} satisfies Record<string, () => Promise<AnimationClipConfig<string>>>;
