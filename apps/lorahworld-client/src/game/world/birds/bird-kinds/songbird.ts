// songbird.ts — little brown finches over the meadows and woods: flocks
// that bound along, a burst of wingbeats then a dip with wings tucked,
// hop about the grass near players, and come home to a nest at dusk.

import type { IBirdKindDefinition } from "./BirdKind";

export const SONGBIRD: IBirdKindDefinition = {
  id: "songbird",
  display_name: "Songbird",
  activity: "day",
  look: {
    silhouette: "bird",
    body: "#8a5a34",
    belly: "#dcb88c",
    head: "#a44c2e",
    beak: "#d9b56a",
    wing: "#6e4a2c",
    wing_tip: "#3a2a1e",
    tail: "#5a3c24",
    body_length: 0.26,
    wingspan: 0.5,
    wing_chord: 0.12,
    wing_taper: 0.45,
    wing_sweep: 0.3,
    tail_length: 0.12,
    tail_fork: 0,
  },
  flight: {
    cruise_speed: 6,
    flap_hz: 9,
    flap_amplitude: 0.9,
    glide_share: 0.35,
    glide_dihedral: 0.05,
    cruise_height: [6, 13],
    wander_radius: 22,
    agility: 1.3,
  },
  flock_size: [5, 12],
  grounds: { GRASS: 3, AUTUMN_GRASS: 3, DRY_GRASS: 1, COBBLESTONE: 2 },
  perches: true,
  roosts: true,
};
