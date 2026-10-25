"use client";

// ShaderWarmupController.tsx
//
// Runs the shader warm-up (`ShaderWarmup`) and keeps it in step with the
// graphics settings that change every lit shader — today, shadows. The game
// starts with the player's last choice already switched on, so the warm-up
// under the loading screen compiles for it. When the player flips it mid-game
// the warm-up runs again for the new choice — compiling the whole scene and
// everything that can appear in it with the shadows switched on (or off)
// for the compile only — and the scene switches once those programs are
// linked, so the frames after the switch draw with ready shaders instead of
// compiling them one by one as each material comes into view. Flipping it
// back before the warm-up is through simply starts another.

import { useEffect, useLayoutEffect, useState, type ReactElement } from "react";
import { useThree } from "@react-three/fiber";
import useGraphicsSettingsStore from "@/stores/useGraphicsSettingsStore";
import { applySceneShadows } from "@/game/world/atmosphere/lights/scene-shadows";
import ShaderWarmup from "./ShaderWarmup";

interface IWarmupRun {
  /** Remounts the warm-up for each run. */
  generation: number;
  /** The shadow choice it compiles for, switched on once compiled. */
  shadows: boolean;
}

interface IShaderWarmupControllerProps {
  /** Called when a warm-up is done (the first one lifts the loading screen). */
  onDone?: () => void;
}

/** Mounted once inside the game canvas's `<PointLightPool>`, after the scene. */
export default function ShaderWarmupController({ onDone }: IShaderWarmupControllerProps): ReactElement {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const desired: boolean = useGraphicsSettingsStore((store) => store.shadows);
  const [run, setRun] = useState<IWarmupRun>(() => ({ generation: 0, shadows: desired }));

  // The game opens on the player's choice; the loading screen hides the switch
  useLayoutEffect(() => {
    applySceneShadows(gl, scene, run.shadows);
    // Mount only: later runs switch once compiled
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setRun((previous) =>
      previous.shadows === desired
        ? previous
        : { generation: previous.generation + 1, shadows: desired },
    );
  }, [desired]);

  return (
    <ShaderWarmup
      key={run.generation}
      shadows={run.shadows}
      onCompiled={(): void => applySceneShadows(gl, scene, run.shadows)}
      onDone={onDone}
    />
  );
}
