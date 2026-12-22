// crow.ts — black crows over the dead forest's bare dirt and the bleak
// stone and snow of the heights: slow, heavy wingbeats, strutting and
// pecking on the ground near players, and home to their nests on the dead
// trunks at dusk.

import type { IBirdKindDefinition } from "./BirdKind";

export const CROW: IBirdKindDefinition = {
  id: "crow",
  display_name: "Crow",
  activity: "day",
  look: {
    silhouette: "bird",
    body: "#1c1c22",
    belly: "#26262e",
    head: "#18181d",
    beak: "#2c2c30",
    wing: "#15151a",
    wing_tip: "#0d0d10",
    tail: "#141418",
    body_length: 0.48,
    wingspan: 0.95,
    wing_chord: 0.22,
    wing_taper: 0.25,
    wing_sweep: 0.15,
    tail_length: 0.2,
    tail_fork: 0,
  },
  flight: {
    cruise_speed: 6.5,
    flap_hz: 3.5,
    flap_amplitude: 0.6,
    glide_share: 0.3,
    glide_dihedral: 0.08,
    cruise_height: [10, 20],
    wander_radius: 28,
    agility: 0.9,
  },
  flock_size: [5, 10],
  grounds: { DIRT: 3, STONE: 1.5, SNOW: 1, GRAVEL: 0.5, COBBLESTONE: 0.5 },
  perches: true,
  roosts: true,
};
