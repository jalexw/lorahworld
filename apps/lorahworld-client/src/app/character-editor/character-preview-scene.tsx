"use client";

import Character from "@/game/character";
import { type PlayerAppearanceDefinition } from "@lorahworld/common/player";
import {
  Environment,
  OrbitControls,
  PerspectiveCamera,
  Grid,
} from "@react-three/drei";
import { Canvas, extend, useFrame } from "@react-three/fiber";
import { cn } from "@schemavaults/ui";
import {
  Component,
  type PropsWithChildren,
  type ReactElement,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from "react";
import { AmbientLight, DirectionalLight, type Group } from "three";
import useCharacterEditorConfig from "./useCharacterEditorConfig";
import useIsPreviewRotating from "./useIsPreviewRotating";
import { CharacterEditorPreviewAnimationContext } from "./CharacterEditorPreviewAnimationContext";
import useDebug from "@/hooks/useDebug";
import PlayableCharacterBaseModelProvider from "@/providers/PlayableCharacterBaseModelProvider";
import useShouldDisplayViewportGrid from "./useShouldDisplayViewportGrid";
import { useCharacterAnimations } from "@/game/character/CharacterAnimations";
import { useAvailableCharacterPreviewAnimations, useSetAvailableCharacterPreviewAnimations } from "./useAvailableCharacterPreviewAnimationsStore";
import CharacterPreviewLoadingFallback from "./CharacterPreviewLoadingFallback";
import CharacterAnimationClipsStoreContext from "@/contexts/CharacterAnimationClipsStoreContext";
import useApplyCharacterPreviewAnimation from "./useApplyCharacterPreviewAnimation";

extend({
  DirectionalLight,
  AmbientLight,
});

function CharacterPreviewComponent(): ReactElement {
  const debug: boolean = useDebug();

  if (debug) {
    console.log("[CharacterPreviewComponent] render()");
  }

  const characterContainerRef = useRef<Group | null>(null);
  const characterModelRef = useRef<Group | null>(null);
  const config: PlayerAppearanceDefinition = useCharacterEditorConfig();
  const isRotating: boolean = useIsPreviewRotating();
  const animation: string | null = useContext(
    CharacterEditorPreviewAnimationContext,
  );

  useApplyCharacterPreviewAnimation(characterModelRef);

  useFrame((state, delta: number) => {
    if (isRotating) {
      if (characterContainerRef.current) {
        characterContainerRef.current.rotation.y += delta * 0.5;
      }
    }
  });

  useEffect(() => {

  })

  return (
    <PlayableCharacterBaseModelProvider>
      <group ref={characterContainerRef} position={[0, 0, 0]}>
        <Character
          config={config}
          animation={animation ?? "idle"}
          ref={characterModelRef}
        />
      </group>
    </PlayableCharacterBaseModelProvider>
  );
}

function CharacterPreviewScene(): ReactElement {
  const grid = useShouldDisplayViewportGrid();

  return (
    <>
      <PerspectiveCamera position={[0, 4, 10]} fov={50} makeDefault />
      <ambientLight intensity={0.6} />
      <directionalLight position={[10, 10, 5]} intensity={1} />
      <CharacterPreviewComponent />
      <OrbitControls enablePan={false} enableZoom={true} />
      <Environment preset="studio" />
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
