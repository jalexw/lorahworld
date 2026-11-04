"use client";

// AmbientLife.tsx
//
// The small life and drifting particles that make the world feel lived in:
// fireflies, butterflies, falling leaves and petals, campfire smoke and
// embers, the spray of the fountains, cave dust. Cosmetic, client-only and seeded; reads the shared
// atmosphere frame (`../atmosphere/atmosphere-frame-instance.ts`). Every
// effect is one or two instanced meshes or point clouds, always mounted
// (so the shader warm-up compiles them while loading) and hidden while it
// has nothing to show; none re-renders React after mounting.

import type { ReactElement } from "react";
import Fireflies from "./fireflies/Fireflies";
import Butterflies from "./butterflies/Butterflies";
import FallingLeaves from "./falling-leaves/FallingLeaves";
import CampfireSmoke from "./campfire-smoke/CampfireSmoke";
import FountainSpray from "./fountain-spray/FountainSpray";
import CaveDust from "./cave-dust/CaveDust";

function AmbientLife(): ReactElement {
  return (
    <>
      {/** Blinking glows over the grass and by the water, dusk to dawn */}
      <Fireflies />
      {/** Round the flowers near the player, by day in fair weather */}
      <Butterflies />
      {/** Autumn leaves and cherry petals drifting down on the wind */}
      <FallingLeaves />
      {/** A plume and popping embers over each nearby campfire */}
      <CampfireSmoke />
      {/** Water playing in each nearby fountain */}
      <FountainSpray />
      {/** Motes hanging in a cavern's air */}
      <CaveDust />
    </>
  );
}

export { AmbientLife };
export default AmbientLife;
