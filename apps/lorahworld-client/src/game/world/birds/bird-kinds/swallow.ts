// swallow.ts — navy-backed swallows with forked tails, skimming low and
// fast over the grasslands and savanna in long swooping glides. They never
// land near players and have no nest to come home to here.

import type { IBirdKindDefinition } from "./BirdKind";

export const SWALLOW: IBirdKindDefinition = {
  id: "swallow",
  display_name: "Swallow",
  activity: "day",
  look: {
    silhouette: "bird",
    body: "#1f2c52",
    belly: "#efe6d8",
    head: "#a8442c",
    beak: "#1a1a1a",
    wing: "#1b2544",
    wing_tip: "#121a30",
    tail: "#1b2544",
    body_length: 0.24,
    wingspan: 0.62,
    wing_chord: 0.1,
    wing_taper: 0.8,
    wing_sweep: 1.1,
    tail_length: 0.12,
    tail_fork: 0.08,
  },
  flight: {
    cruise_speed: 8.5,
    flap_hz: 7,
    flap_amplitude: 0.8,
    glide_share: 0.45,
    glide_dihedral: 0,
    cruise_height: [3, 9],
    wander_radius: 26,
    agility: 2.2,
  },
  flock_size: [6, 14],
  grounds: { GRASS: 2, DRY_GRASS: 3, COBBLESTONE: 1 },
  perches: false,
  roosts: false,
};
