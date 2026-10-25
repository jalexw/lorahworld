// BirdKind.ts
//
// What a kind of bird (or bat) is, as data: how it looks (colours and
// proportions, built into its model by `model/bird-geometry.ts`), how it
// flies (speed, wingbeat, how much of the time it glides, how high), how
// big its flocks are, which ground it gathers over, and whether it lands
// near players or comes home to a nest at dusk. Adding a kind is a module
// beside this one and an entry in `registry.ts`; the flocks, the perched
// birds, the bats and the models all walk the registry.

import type { TerrainType } from "@lorahworld/common/Terrain";

export const BIRD_KIND_IDS = ["songbird", "swallow", "crow", "gull", "bat"] as const;

export type BirdKindId = (typeof BIRD_KIND_IDS)[number];

/** When a kind is about: birds by day, bats at dusk and by night (and always underground). */
export type BirdActivity = "day" | "night";

/** What a bird flies over: open water, or the ground's material. */
export type BirdGround = TerrainType | "water";

/** A bird's body shape: feathered, or a bat's furry body and membrane wings. */
export type BirdSilhouette = "bird" | "bat";

/** Colours (CSS hex) and proportions (world units) of a kind's model. */
export interface IBirdLook {
  readonly silhouette: BirdSilhouette;
  readonly body: string;
  readonly belly: string;
  readonly head: string;
  /** The beak (bats: their ears). */
  readonly beak: string;
  readonly wing: string;
  /** The outer part of the wing (a gull's black tips, a finch's dark primaries). */
  readonly wing_tip: string;
  readonly tail: string;
  /** Nose to tail of the body, without the tail feathers. */
  readonly body_length: number;
  /** Tip to tip with the wings spread. */
  readonly wingspan: number;
  /** How deep (front to back) a wing is at the shoulder. */
  readonly wing_chord: number;
  /** How much a wing narrows to its tip, in [0, 1) (0: as deep at the tip as at the shoulder). */
  readonly wing_taper: number;
  /** How far back its tip sweeps, as a share of the chord. */
  readonly wing_sweep: number;
  readonly tail_length: number;
  /** How deeply the tail is forked (a swallow's streamers), 0 for a square tail. */
  readonly tail_fork: number;
}

export interface IBirdFlight {
  /** Cruising speed in world units per second. */
  readonly cruise_speed: number;
  /** Wingbeats per second while flapping. */
  readonly flap_hz: number;
  /** How far the wings swing up and down from level, in radians. */
  readonly flap_amplitude: number;
  /** The share of the time it glides between bouts of flapping, in [0, 1]. */
  readonly glide_share: number;
  /** The wings' upward angle held while gliding, in radians. */
  readonly glide_dihedral: number;
  /** How high above the ground (or the water) its flocks fly, inclusive range. */
  readonly cruise_height: readonly [number, number];
  /** How far a flock roams from the spot it gathered over. */
  readonly wander_radius: number;
  /** How sharply it turns and weaves (1 ordinary; swallows and bats more). */
  readonly agility: number;
}

export interface IBirdKindDefinition {
  readonly id: BirdKindId;
  readonly display_name: string;
  readonly activity: BirdActivity;
  readonly look: IBirdLook;
  readonly flight: IBirdFlight;
  /** How many fly together, inclusive range. */
  readonly flock_size: readonly [number, number];
  /**
   * The grounds its flocks gather over, each with a weight: where several
   * kinds share a ground, the weights decide between them.
   */
  readonly grounds: Readonly<Partial<Record<BirdGround, number>>>;
  /** Only where open water is near (a gull over a beach, not over the desert). */
  readonly coastal?: boolean;
  /** Whether it lands near players to hop and peck — and scatters when they come close. */
  readonly perches: boolean;
  /** Whether its flocks come home to a nearby nest at dusk. */
  readonly roosts: boolean;
}
