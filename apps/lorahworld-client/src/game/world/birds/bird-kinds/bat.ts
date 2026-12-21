// bat.ts — small dark bats flickering about at dusk and through the night
// over any land (and the water), and always round a cave's or dungeon's
// visitors: fast, fluttering wingbeats, never a glide, darting this way
// and that.

import type { IBirdKindDefinition } from "./BirdKind";

export const BAT: IBirdKindDefinition = {
  id: "bat",
  display_name: "Bat",
  activity: "night",
  look: {
    silhouette: "bat",
    body: "#3a2e2a",
    belly: "#4a3a32",
    head: "#3a2e2a",
    beak: "#2a201c",
    wing: "#2e2420",
    wing_tip: "#221a17",
    tail: "#2e2420",
    body_length: 0.14,
    wingspan: 0.46,
    wing_chord: 0.16,
    wing_taper: 0.3,
    wing_sweep: 0.1,
    tail_length: 0,
    tail_fork: 0,
  },
  flight: {
    cruise_speed: 6,
    flap_hz: 11,
    flap_amplitude: 1,
    glide_share: 0,
    glide_dihedral: 0,
    cruise_height: [3, 9],
    wander_radius: 6,
    agility: 3,
  },
  flock_size: [2, 5],
  grounds: {
    GRASS: 1,
    DIRT: 1.5,
    STONE: 1,
    SAND: 0.5,
    SNOW: 0.5,
    GRAVEL: 1,
    COBBLESTONE: 1,
    DRY_GRASS: 1,
    AUTUMN_GRASS: 1.5,
    water: 0.7,
  },
  perches: false,
  roosts: false,
};
