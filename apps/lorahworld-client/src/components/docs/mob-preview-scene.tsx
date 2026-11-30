"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
} from "react";
import { Canvas, extend, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import {
  AmbientLight,
  Box3,
  DirectionalLight,
  PerspectiveCamera,
  PMREMGenerator,
  type Group,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { MobTypeId } from "@lorahworld/common/Combat";
import {
  getMobModel,
  type MobModelRegistryEntry,
} from "@/game/world/mobs/mob-models";
import {
  getMobPreviewFrame,
  type IMobModelBounds,
  type IMobPreviewFrame,
} from "./mob-preview-framing";

extend({ AmbientLight, DirectionalLight });

const PREVIEW_FOV_DEGREES = 35 as const satisfies number;

/** Camera elevation above the mob's middle, so previews look slightly down. */
const PREVIEW_ELEVATION_RADIANS = 0.22 as const satisfies number;

const AUTO_ROTATE_SPEED = 1.6 as const satisfies number;

/** How far in and out of the framed distance the viewer may zoom. */
const MIN_ZOOM_FACTOR = 0.45 as const satisfies number;
const MAX_ZOOM_FACTOR = 3 as const satisfies number;

/** The extents of a model, or nothing if it rendered no geometry at all. */
function measureModelBounds(group: Group): IMobModelBounds | null {
  const box = new Box3().setFromObject(group);
  if (box.isEmpty()) {
    return null;
  }
  return {
    minY: box.min.y,
    maxY: box.max.y,
    horizontalRadius: Math.max(
      Math.abs(box.min.x),
      Math.abs(box.max.x),
      Math.abs(box.min.z),
      Math.abs(box.max.z),
    ),
  };
}

/**
 * The mob's own in-game model, measured once it has mounted so the camera can
 * frame whatever it turns out to be.
 */
function MobPreviewModel({
  mob_type_id,
  variant_id,
  shorn,
  onMeasured,
}: {
  mob_type_id: MobTypeId;
  variant_id?: string;
  shorn?: boolean;
  onMeasured: (bounds: IMobModelBounds) => void;
}): ReactElement {
  const groupRef = useRef<Group | null>(null);
  const { Model }: MobModelRegistryEntry = getMobModel(mob_type_id);

  useLayoutEffect((): void => {
    const group: Group | null = groupRef.current;
    if (!group) {
      return;
    }
    const bounds: IMobModelBounds | null = measureModelBounds(group);
    if (bounds) {
      onMeasured(bounds);
    }
  }, [mob_type_id, onMeasured]);

  return (
    <group ref={groupRef}>
      <Model variant_id={variant_id} shorn={shorn} />
    </group>
  );
}

/**
 * Studio lighting baked from three's {@link RoomEnvironment}, matching the
 * character editor's preview — code-defined, so it costs no HDR asset.
 */
function ProceduralStudioEnvironment(): null {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);

  useEffect(() => {
    const pmremGenerator = new PMREMGenerator(gl);
    const environmentMap = pmremGenerator
      .fromScene(new RoomEnvironment(), 0.04)
      .texture;
    scene.environment = environmentMap;
    return (): void => {
      scene.environment = null;
      environmentMap.dispose();
      pmremGenerator.dispose();
    };
  }, [gl, scene]);

  return null;
}

function MobPreviewScene({
  mob_type_id,
  variant_id,
  shorn,
  autoRotate,
}: MobPreviewSceneProps): ReactElement {
  const [bounds, setBounds] = useState<IMobModelBounds | null>(null);
  const onMeasured = useCallback((measured: IMobModelBounds): void => {
    setBounds(measured);
  }, []);

  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);

  const aspectRatio: number = size.width / Math.max(size.height, 1);
  const fovDegrees: number =
    camera instanceof PerspectiveCamera ? camera.fov : PREVIEW_FOV_DEGREES;
  const fovRadians: number = (fovDegrees * Math.PI) / 180;
  const frame: IMobPreviewFrame | null = bounds
    ? getMobPreviewFrame(bounds, fovRadians, aspectRatio)
    : null;
  const targetY: number = frame ? frame.targetY : 0;
  const distance: number = frame ? frame.distance : 4;

  // Re-aim whenever the framing changes (the model was measured, or the
  // viewport was resized). Orbiting between those moments is the viewer's.
  useEffect((): void => {
    camera.position.set(
      0,
      targetY + distance * Math.sin(PREVIEW_ELEVATION_RADIANS),
      distance * Math.cos(PREVIEW_ELEVATION_RADIANS),
    );
    camera.lookAt(0, targetY, 0);
  }, [camera, targetY, distance]);

  return (
    <>
      <ambientLight intensity={0.6} />
      <directionalLight position={[10, 10, 5]} intensity={1} />
      <ProceduralStudioEnvironment />
      <MobPreviewModel
        mob_type_id={mob_type_id}
        variant_id={variant_id}
        shorn={shorn}
        onMeasured={onMeasured}
      />
      <OrbitControls
        makeDefault
        target={[0, targetY, 0]}
        enablePan={false}
        autoRotate={autoRotate}
        autoRotateSpeed={AUTO_ROTATE_SPEED}
        minDistance={distance * MIN_ZOOM_FACTOR}
        maxDistance={distance * MAX_ZOOM_FACTOR}
      />
    </>
  );
}

export interface MobPreviewSceneProps {
  mob_type_id: MobTypeId;
  /**
   * Which of the type's variants to dress the model in (its default when
   * omitted). Variants only recolour a model, so the framing stays put.
   */
  variant_id?: string;
  /**
   * For a woolly animal (a sheep): draw it freshly shorn. The framing stays
   * put — the fleece is the larger of the two.
   */
  shorn?: boolean;
  /** Whether the camera slowly orbits the mob on its own. */
  autoRotate: boolean;
}

/**
 * A turntable of one mob type, drawn with the very same model the game puts in
 * the world (mob models are registered client-side in
 * `game/world/mobs/mob-models.ts`), so the wiki cannot show a mob the game
 * does not.
 *
 * Loaded through a dynamic import by `mob-preview.tsx`, which also decides
 * when a preview is on screen and worth giving a WebGL context to.
 */
export default function MobPreviewCanvas(
  props: MobPreviewSceneProps,
): ReactElement {
  return (
    <Canvas
      className="h-full w-full"
      camera={{ fov: PREVIEW_FOV_DEGREES, position: [0, 1, 4] }}
    >
      <MobPreviewScene {...props} />
    </Canvas>
  );
}
