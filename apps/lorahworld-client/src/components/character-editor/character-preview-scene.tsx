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
  RefObject,
  useRef,
} from "react";
import { AmbientLight, DirectionalLight, type Group } from "three";
import useCharacterEditorConfig from "@/components/character-editor/hooks/useCharacterEditorConfig";
import useIsPreviewRotating from "@/components/character-editor/hooks/useIsPreviewRotating";
import useDebug from "@/hooks/useDebug";
import PlayableCharacterBaseModelProvider from "@/providers/PlayableCharacterBaseModelProvider";
import useShouldDisplayViewportGrid from "@/components/character-editor/hooks/useShouldDisplayViewportGrid";
import { useAvailableCharacterPreviewAnimations } from "@/components/character-editor/hooks/useAvailableCharacterPreviewAnimationsStore";
import CharacterPreviewLoadingFallback from "./CharacterPreviewLoadingFallback";
import CharacterAnimationClipsStoreContext from "@/contexts/CharacterAnimationClipsStoreContext";
import useApplyCharacterPreviewAnimation from "@/components/character-editor/hooks/useApplyCharacterPreviewAnimation";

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
  useApplyCharacterRotationEffect(characterContainerRef);
  useApplyCharacterPreviewAnimation(characterModelRef);

  return (
    <PlayableCharacterBaseModelProvider>
      <group ref={characterContainerRef} position={[0, 0, 0]}>
        <Character appearance={config} ref={characterModelRef} />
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
      {/* Self-hosted copy of drei's "studio" preset HDR
          (pmndrs/drei-assets studio_small_03_1k.hdr): the preset variant
          streams it from an external CDN at runtime, which breaks the editor
          in offline/CI environments and adds a third-party dependency in
          production. */}
      <Environment files="/hdri/studio_small_03_1k.hdr" />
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
