"use client";

// NightSky.tsx
//
// What shines in the sky besides the sun and the stars: the moon and its
// phases (red on a blood moon), shooting stars and meteor showers, and the
// aurora over the snow. Each renderer reads the shared atmosphere frame
// (`../atmosphere-frame-instance.ts`) every frame and hides itself while it
// cannot be seen; all of them are always mounted, so the shader warm-up
// compiles their materials while the world loads.

import type { ReactElement } from "react";
import AuroraRenderer from "./AuroraRenderer";
import ShootingStarsRenderer from "./ShootingStarsRenderer";
import MoonRenderer from "./MoonRenderer";

function NightSky(): ReactElement {
  return (
    <>
      <AuroraRenderer />
      <ShootingStarsRenderer />
      <MoonRenderer />
    </>
  );
}

export { NightSky };
export default NightSky;
