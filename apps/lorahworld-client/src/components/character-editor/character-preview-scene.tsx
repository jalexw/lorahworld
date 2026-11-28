"use client";

import Character from "@/game/character";
import { type PlayerAppearanceDefinition } from "@lorahworld/common/player";
import { OrbitControls, PerspectiveCamera, Grid } from "@react-three/drei";
import { Canvas, extend, useFrame, useThree } from "@react-three/fiber";
import { cn } from "@schemavaults/ui";
import {
  Component,
  type PropsWithChildren,
  type ReactElement,
  type ReactNode,
  RefObject,
  useEffect,
  useRef,
} from "react";
import {
  AmbientLight,
  DirectionalLight,
  PMREMGenerator,
  type Group,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import useCharacterEditorConfig from "@/components/character-editor/hooks/useCharacterEditorConfig";
import useIsPreviewRotating from "@/components/character-editor/hooks/useIsPreviewRotating";
import { useGamepadPreviewSpin } from "@/game/controls/gamepad/page/gamepad-preview-spin";
import useDebug from "@/hooks/useDebug";
import PlayableCharacterBaseModelProvider from "@/providers/PlayableCharacterBaseModelProvider";
import useShouldDisplayViewportGrid from "@/components/character-editor/hooks/useShouldDisplayViewportGrid";
import { useAvailableCharacterPreviewAnimations } from "@/components/character-editor/hooks/useAvailableCharacterPreviewAnimationsStore";
import CharacterPreviewLoadingFallback from "./CharacterPreviewLoadingFallback";
import CharacterAnimationClipsStoreContext from "@/contexts/CharacterAnimationClipsStoreContext";
import useApplyCharacterPreviewAnimation from "@/components/character-editor/hooks/useApplyCharacterPreviewAnimation";
import useActivePreviewItem from "@/components/character-editor/hooks/useActivePreviewItem";
import usePreviewEquipment from "@/components/character-editor/hooks/usePreviewEquipment";
import usePreviewBowDrawSource from "@/components/character-editor/hooks/usePreviewBowDrawSource";
import HeldBowDrawContext from "@/game/items/bow/HeldBowDrawContext";
import {
  CHARACTER_PREVIEW_CAMERA_POSITION,
  getCharacterPreviewOrbitTarget,
} from "./character-preview-framing";

extend({
  DirectionalLight,
  AmbientLight,
});

function useApplyCharacterRotationEffect(ref: RefObject<Group | null>): void {
  const isRotating: boolean = useIsPreviewRotating();
  useFrame((_, delta: number) => {
    if (isRotating) {
      if (ref.current) {
        ref.current.rotation.y += delta * 0.5;
      }
    }
  });
}

function CharacterPreviewComponent(): ReactElement {
  const debug: boolean = useDebug();

  if (debug) {
    console.log("[CharacterPreviewComponent] render()");
  }

  const characterContainerRef = useRef<Group | null>(null);
  const characterModelRef = useRef<Group | null>(null);
  const config: PlayerAppearanceDefinition = useCharacterEditorConfig();
  const heldItemTypeId = useActivePreviewItem();
  const equipment = usePreviewEquipment();
  useApplyCharacterRotationEffect(characterContainerRef);
  // A gamepad's right stick turns the character, side to side
  useGamepadPreviewSpin(characterContainerRef);
  const heldItemCarryWeightRef =
    useApplyCharacterPreviewAnimation(characterModelRef);
  // A bow in the preview's hand follows the bow clips when they are picked
  const bowDraw = usePreviewBowDrawSource();

  return (
    <PlayableCharacterBaseModelProvider>
      <group ref={characterContainerRef} position={[0, 0, 0]}>
        <HeldBowDrawContext.Provider value={bowDraw}>
          <Character
            appearance={config}
            ref={characterModelRef}
            heldItemTypeId={heldItemTypeId}
            equipment={equipment}
            heldItemCarryWeightRef={heldItemCarryWeightRef}
          />
        </HeldBowDrawContext.Provider>
      </group>
    </PlayableCharacterBaseModelProvider>
  );
}

/**
 * Fully procedural studio lighting: bakes three's {@link RoomEnvironment} — a
 * room with area lights defined entirely in code — into a PMREM environment
 * map. Replaces the previous drei `<Environment>` usage, which needed a 1.6MB
 * HDR asset (or a CDN fetch) to achieve the same neutral studio look.
 */
function ProceduralStudioEnvironment(): null {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);

  useEffect(() => {
    const pmremGenerator = new PMREMGenerator(gl);
    const environmentMap = pmremGenerator.fromScene(
      new RoomEnvironment(),
      0.04,
    ).texture;
    scene.environment = environmentMap;
    return (): void => {
      scene.environment = null;
      environmentMap.dispose();
      pmremGenerator.dispose();
    };
  }, [gl, scene]);

  return null;
}

function CharacterPreviewScene(): ReactElement {
  const grid = useShouldDisplayViewportGrid();
  const config: PlayerAppearanceDefinition = useCharacterEditorConfig();
  // The character stands with its feet at the origin, so the camera is aimed
  // at the middle of its torso instead: that is what sits at the centre of
  // the viewport, and what the camera orbits around. It follows the height
  // slider (the camera itself stays where the player left it, only re-aiming).
  const orbitTarget: [number, number, number] =
    getCharacterPreviewOrbitTarget(config);

  return (
    <>
      <PerspectiveCamera
        position={CHARACTER_PREVIEW_CAMERA_POSITION}
        fov={50}
        makeDefault
      />
      <ambientLight intensity={0.6} />
      <directionalLight position={[10, 10, 5]} intensity={1} />
      <CharacterPreviewComponent />
      <OrbitControls target={orbitTarget} enablePan={false} enableZoom={true} />
      <ProceduralStudioEnvironment />
      {grid.showViewportGrid && <Grid cellSize={0.1} scale={10} />}
    </>
  );
}

function CharacterPreviewCanvas(): ReactElement {
  return (
    <Canvas className="w-full h-full">
      <CharacterPreviewScene />
    </Canvas>
  );
}

interface CharacterPreviewErrorBoundaryProps extends PropsWithChildren {}

interface CharacterPreviewErrorBoundaryState {
  hasError: boolean;
}

class CharacterPreviewErrorBoundary extends Component<
  CharacterPreviewErrorBoundaryProps,
  CharacterPreviewErrorBoundaryState
> {
  public constructor(props: CharacterPreviewErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  public static getDerivedStateFromError(error: unknown) {
    // Update state so the next render will show the fallback UI.
    return { hasError: true };
  }

  public componentDidCatch(error: unknown, errorInfo: unknown) {
    // You can also log the error to an error reporting service
    // logErrorToMyService(error, errorInfo);
    console.error(error);
  }

  public render(): ReactNode {
    if (this.state.hasError) {
      // You can render any custom fallback UI
      return (
        <div
          className={cn(
            "w-full h-full bg-red-400",
            "flex items-center justify-center",
          )}
        >
          <p>Something went wrong rendering the character preview!</p>
        </div>
      );
    }

    return this.props.children;
  }
}

function CharacterPreview(): ReactElement {
  const debug: boolean = useDebug();

  if (debug) {
    console.log("[CharacterPreview] render()");
  }

  const animations = useAvailableCharacterPreviewAnimations();

  if (!animations) {
    return (
      <CharacterPreviewLoadingFallback message="Loading character animations..." />
    );
  }

  return (
    <CharacterPreviewErrorBoundary>
      <CharacterAnimationClipsStoreContext.Provider value={animations}>
        <CharacterPreviewCanvas />
      </CharacterAnimationClipsStoreContext.Provider>
    </CharacterPreviewErrorBoundary>
  );
}
CharacterPreview.displayName = "CharacterPreview";

export default CharacterPreview;
