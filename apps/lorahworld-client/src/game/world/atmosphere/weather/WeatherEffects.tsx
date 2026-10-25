"use client";

// WeatherEffects.tsx
//
// What the weather draws: the falling rain (or snow), the clouds and the
// lightning. Reads the shared atmosphere frame (`../atmosphere-frame-instance.ts`).

import type { ReactElement } from "react";
import RainRenderer from "../RainRenderer";

function WeatherEffects(): ReactElement {
  return <RainRenderer />;
}

export { WeatherEffects };
export default WeatherEffects;
