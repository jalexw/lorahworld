import type { SkillTreeId } from "@/SkillTrees/SkillTreeId";
import {
  MELEE_ATTACK_ARC_RADIANS,
  MELEE_ATTACK_COOLDOWN_SECONDS,
  MELEE_ATTACK_DAMAGE,
  MELEE_ATTACK_RANGE,
} from "./combat-constants";

/**
 * Every way a weapon can be swung. A melee weapon names its own strike
 * (`ItemUseAction`'s `strike_id` — a stick or a stone axe swings, a sword
 * slashes, a battleaxe cleaves) and a sword or a battleaxe can be taught
 * more (the swordsmanship and axemanship trees' techniques, bound to the
 * weapon; see `@/ItemAbilities`). Like spells, a strike is data: the
 * `meleeAttack` request names it and the server takes its numbers from
 * here. Each one has its own animation on the client (its strike
 * animation registry).
 */
export const meleeStrikeIds = [
  "swing",
  "sword_slash",
  "thrust",
  "crushing_blow",
  "whirlwind",
  "cleave",
  "reaping_sweep",
  "sunder",
  "earthshaker",
] as const satisfies readonly string[];

export type MeleeStrikeId = (typeof meleeStrikeIds)[number];

export function isMeleeStrikeId(value: unknown): value is MeleeStrikeId {
  return (
    typeof value === "string" && (meleeStrikeIds as readonly string[]).includes(value)
  );
}

export interface MeleeStrikeDefinition {
  readonly strike_id: MeleeStrikeId;
  readonly display_name: string;
  readonly description: string;
  /** Public asset path of its 16×16 pixel-art icon (the ability bar, the wiki). */
  readonly icon_path: string;
  /**
   * Damage to everything in the arc, for an attacker whose Attack stat is
   * at its base value (and before the tree's `melee_damage` skills).
   */
  readonly damage: number;
  /** How far (horizontally) it reaches from the attacker. */
  readonly range: number;
  /** Total width of the arc, centred on the attacker's facing. */
  readonly arc_radians: number;
  /** Time before the attacker can strike again (any strike). */
  readonly cooldown_seconds: number;
  /**
   * The tree it trains when it wounds a mob, and whose `melee_*` modifiers
   * tune it; absent for a plain swing, which trains nothing.
   */
  readonly skill_tree_id?: SkillTreeId;
}

export const MELEE_STRIKES: Record<MeleeStrikeId, MeleeStrikeDefinition> = {
  swing: {
    strike_id: "swing",
    display_name: "Swing",
    description: "A plain swing of whatever is in hand, catching everything in front of you.",
    icon_path: "/strikes/swing.png",
    damage: MELEE_ATTACK_DAMAGE,
    range: MELEE_ATTACK_RANGE,
    arc_radians: MELEE_ATTACK_ARC_RADIANS,
    cooldown_seconds: MELEE_ATTACK_COOLDOWN_SECONDS,
  },
  sword_slash: {
    strike_id: "sword_slash",
    display_name: "Slash",
    description: "A quick cut of the blade across everything in front of you.",
    icon_path: "/strikes/sword_slash.png",
    damage: 15,
    range: 2.8,
    arc_radians: MELEE_ATTACK_ARC_RADIANS,
    cooldown_seconds: MELEE_ATTACK_COOLDOWN_SECONDS,
    skill_tree_id: "swordsmanship",
  },
  thrust: {
    strike_id: "thrust",
    display_name: "Thrust",
    description:
      "A lunge of the point: reaches far past a slash and hits harder, but only what is straight ahead.",
    icon_path: "/strikes/thrust.png",
    damage: 22,
    range: 4.2,
    arc_radians: (40 * Math.PI) / 180,
    cooldown_seconds: 0.8,
    skill_tree_id: "swordsmanship",
  },
  crushing_blow: {
    strike_id: "crushing_blow",
    display_name: "Crushing Blow",
    description:
      "A slow two-handed chop that lands more than twice as hard as a slash, in a narrower arc.",
    icon_path: "/strikes/crushing_blow.png",
    damage: 34,
    range: 2.6,
    arc_radians: (80 * Math.PI) / 180,
    cooldown_seconds: 1.8,
    skill_tree_id: "swordsmanship",
  },
  whirlwind: {
    strike_id: "whirlwind",
    display_name: "Whirlwind",
    description:
      "A full spin with the blade out, striking everything around you — behind you too.",
    icon_path: "/strikes/whirlwind.png",
    damage: 20,
    range: 3.0,
    arc_radians: 2 * Math.PI,
    cooldown_seconds: 2.5,
    skill_tree_id: "swordsmanship",
  },
  cleave: {
    strike_id: "cleave",
    display_name: "Cleave",
    description:
      "A heavy two-handed chop down and across: lands harder than a sword's slash, but the axe takes longer to come round again.",
    icon_path: "/strikes/cleave.png",
    damage: 21,
    range: 2.9,
    arc_radians: (110 * Math.PI) / 180,
    cooldown_seconds: 0.75,
    skill_tree_id: "axemanship",
  },
  reaping_sweep: {
    strike_id: "reaping_sweep",
    display_name: "Reaping Sweep",
    description:
      "A long, flat swing at waist height that reaps everything in a half circle in front of you.",
    icon_path: "/strikes/reaping_sweep.png",
    damage: 17,
    range: 3.3,
    arc_radians: Math.PI,
    cooldown_seconds: 1.2,
    skill_tree_id: "axemanship",
  },
  sunder: {
    strike_id: "sunder",
    display_name: "Sunder",
    description:
      "The axe raised high overhead and brought down with all your weight: the hardest single blow of any weapon, but only straight ahead and slow to recover from.",
    icon_path: "/strikes/sunder.png",
    damage: 46,
    range: 2.7,
    arc_radians: (50 * Math.PI) / 180,
    cooldown_seconds: 2.4,
    skill_tree_id: "axemanship",
  },
  earthshaker: {
    strike_id: "earthshaker",
    display_name: "Earthshaker",
    description:
      "Leap and drive the axe into the ground: the shock wounds everything around you — behind you too.",
    icon_path: "/strikes/earthshaker.png",
    damage: 30,
    range: 3.4,
    arc_radians: 2 * Math.PI,
    cooldown_seconds: 3.2,
    skill_tree_id: "axemanship",
  },
};

export function getMeleeStrikeDefinition(strike_id: MeleeStrikeId): MeleeStrikeDefinition {
  const definition = MELEE_STRIKES[strike_id];
  if (!definition) {
    throw new Error(`Unknown melee strike: '${String(strike_id)}'`);
  }
  return definition;
}

export function listMeleeStrikeDefinitions(): readonly MeleeStrikeDefinition[] {
  return meleeStrikeIds.map((strike_id) => getMeleeStrikeDefinition(strike_id));
}

/** The strike a melee weapon makes on its own (no technique chosen). */
export const DEFAULT_MELEE_STRIKE_ID: MeleeStrikeId = "swing";
