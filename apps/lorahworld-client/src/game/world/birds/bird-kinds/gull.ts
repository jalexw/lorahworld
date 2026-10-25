// gull.ts — white gulls with grey backs and black wingtips over the sea
// and its shores: long, stiff-winged glides with a few lazy wingbeats, and
// bobbing on the water or standing about the beach near players.

import type { IBirdKindDefinition } from "./BirdKind";

export const GULL: IBirdKindDefinition = {
  id: "gull",
  display_name: "Gull",
  activity: "day",
  look: {
    silhouette: "bird",
    body: "#f2f2ee",
    belly: "#ffffff",
    head: "#ffffff",
    beak: "#e8b830",
    wing: "#a8b0b8",
    wing_tip: "#1e1e22",
    tail: "#f4f4f0",
    body_length: 0.55,
    wingspan: 1.4,
    wing_chord: 0.2,
    wing_taper: 0.65,
    wing_sweep: 0.7,
    tail_length: 0.16,
    tail_fork: 0,
  },
  flight: {
    cruise_speed: 7,
    flap_hz: 2.6,
    flap_amplitude: 0.5,
    glide_share: 0.7,
    glide_dihedral: 0.12,
    cruise_height: [8, 18],
    wander_radius: 34,
    agility: 0.8,
  },
  flock_size: [5, 11],
  grounds: { water: 3, SAND: 2, GRAVEL: 2, ICE: 1 },
  coastal: true,
  perches: true,
  roosts: false,
};
