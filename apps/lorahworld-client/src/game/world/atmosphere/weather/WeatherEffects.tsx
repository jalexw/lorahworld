"use client";

// WeatherEffects.tsx
//
// What the weather draws: the clouds and the lightning in the sky
// (`clouds/`, `lightning/`), the rain or snow falling from it
// (`precipitation/`), and the weather on the ground — cloud shadows and wet
// terrain (`TerrainWeatherDriver`). Everything reads the shared atmosphere
// frame (`../atmosphere-frame-instance.ts`) in its own frame callback and is
// hidden while it has nothing to show. All of it stays mounted from the
// start, so the load-time shader warm-up compiles every material here even
// if the first storm is hours away.

import type { ReactElement } from "react";
import CloudRenderer from "./clouds/CloudRenderer";
import LightningBoltRenderer from "./lightning/LightningBoltRenderer";
import RainRenderer from "./precipitation/RainRenderer";
import SnowRenderer from "./precipitation/SnowRenderer";
import TerrainWeatherDriver from "./TerrainWeatherDriver";

function WeatherEffects(): ReactElement {
  return (
    <>
      <CloudRenderer />
      <LightningBoltRenderer />
      <RainRenderer />
      <SnowRenderer />
      <TerrainWeatherDriver />
    </>
  );
}

export { WeatherEffects };
export default WeatherEffects;
