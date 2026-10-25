"use client";

// AmbienceAudio.tsx
//
// The world's soundscape: the looping ambience bed (wind, rain, surf,
// birdsong, crickets, campfires, caves, the deep), thunder after the
// lightning (`useAmbienceSoundscape`) and the local player's footsteps
// (`../footsteps/useFootstepSounds`). Mounted in the scene so both can
// follow the atmosphere frame (`../../world/atmosphere/atmosphere-frame-instance.ts`)
// and the prediction on the render loop; renders nothing.

import type { ReactElement } from "react";
import useAmbienceSoundscape from "./useAmbienceSoundscape";
import useFootstepSounds from "../footsteps/useFootstepSounds";

function AmbienceAudio(): ReactElement | null {
  useAmbienceSoundscape();
  useFootstepSounds();
  return null;
}

export { AmbienceAudio };
export default AmbienceAudio;
