"use client";

import {
  createRoot,
  extend,
  type Catalogue,
  type ReconcilerRoot,
} from "@react-three/fiber";
import { useLayoutEffect, type ReactElement, type RefObject } from "react";
import * as THREE from "three";
import { Box3, OrthographicCamera, PMREMGenerator, type Group } from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  getCharacterHeightScale,
  type PlayerAppearanceDefinition,
} from "@lorahworld/common/player";
import CharacterModel from "@/game/character/CharacterModel";
import PlayableCharacterBaseModelProvider from "@/providers/PlayableCharacterBaseModelProvider";
import { getHeadshotFrame, type IHeadshotFrame } from "./headshot-framing";

// `<Canvas>` extends the whole THREE namespace for us; a hand-rolled root has
// to do it itself, or none of the intrinsic elements below resolve. The cast
// mirrors R3F's own: three exports helper functions alongside its classes, so
// the namespace is not literally a catalogue of constructors.
extend(THREE as unknown as Catalogue);

/**
 * Fires after every commit, once the model below is in the scene and its ref
 * is assigned. React renders the offscreen root concurrently, so the caller
 * waits on this rather than assuming `root.render()` has already drawn.
 */
function ReportCommitted({ onCommitted }: { onCommitted: () => void }): null {
  useLayoutEffect((): void => {
    onCommitted();
  });
  return null;
}

/**
 * The character, lit the same way the character editor's preview lights it so
 * the headshot reads as the same character in the same studio.
 *
 * No animation mixer is attached, so the rig stays in its rest pose — the
 * character stands idle, facing the camera.
 */
function HeadshotScene({
  appearance,
  modelRef,
  onCommitted,
}: {
  appearance: PlayerAppearanceDefinition;
  modelRef: RefObject<Group | null>;
  onCommitted: () => void;
}): ReactElement {
  return (
    <PlayableCharacterBaseModelProvider>
      <ambientLight intensity={0.6} />
      <directionalLight position={[10, 10, 5]} intensity={1} />
      <CharacterModel appearance={appearance} ref={modelRef} />
      <ReportCommitted onCommitted={onCommitted} />
    </PlayableCharacterBaseModelProvider>
  );
}

type HeadshotRootStore = ReturnType<
  ReconcilerRoot<HTMLCanvasElement>["render"]
>;

interface IHeadshotRenderer {
  canvas: HTMLCanvasElement;
  root: ReconcilerRoot<HTMLCanvasElement>;
  camera: OrthographicCamera;
  modelRef: RefObject<Group | null>;
}

/**
 * One canvas, one WebGL context and one React root are shared by every
 * headshot: browsers cap how many live WebGL contexts a page may hold, and a
 * lobby full of players would blow straight through that limit with a context
 * each.
 */
let rendererPromise: Promise<IHeadshotRenderer | null> | null = null;

/** Renders are queued, since they all take turns on the shared canvas. */
let queue: Promise<unknown> = Promise.resolve();

const INITIAL_CANVAS_SIZE = 64 as const satisfies number;

/** Guard against a render that never commits leaving the queue wedged. */
const MOUNT_TIMEOUT_MS = 10_000 as const satisfies number;

async function createRenderer(): Promise<IHeadshotRenderer | null> {
  try {
    const canvas: HTMLCanvasElement = document.createElement("canvas");
    canvas.width = INITIAL_CANVAS_SIZE;
    canvas.height = INITIAL_CANVAS_SIZE;

    const root: ReconcilerRoot<HTMLCanvasElement> = createRoot(canvas);
    await root.configure({
      size: {
        width: INITIAL_CANVAS_SIZE,
        height: INITIAL_CANVAS_SIZE,
        top: 0,
        left: 0,
      },
      dpr: 1,
      // We drive the render ourselves, one frame per headshot.
      frameloop: "never",
      gl: {
        alpha: true,
        // The portrait is deliberately chunky, and the pixel grid reads
        // better with hard edges than with smoothed ones.
        antialias: false,
        preserveDrawingBuffer: true,
      },
    });

    return {
      canvas,
      root,
      camera: new OrthographicCamera(),
      modelRef: { current: null },
    };
  } catch (e: unknown) {
    console.error("Failed to create the character headshot renderer:", e);
    return null;
  }
}

function aimCamera(
  camera: OrthographicCamera,
  frame: IHeadshotFrame,
): void {
  camera.left = -frame.halfExtent;
  camera.right = frame.halfExtent;
  camera.top = frame.halfExtent;
  camera.bottom = -frame.halfExtent;
  camera.near = 0.1;
  camera.far = 100;
  // The character faces +z, so the portrait is shot head-on from the front.
  camera.position.set(0, frame.centerY, 10);
  camera.lookAt(0, frame.centerY, 0);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
}

/** Put the character into the offscreen scene and wait for React to commit it. */
function mountCharacter(
  renderer: IHeadshotRenderer,
  appearance: PlayerAppearanceDefinition,
): Promise<HeadshotRootStore> {
  const { root, modelRef } = renderer;
  return new Promise<HeadshotRootStore>((resolve, reject): void => {
    const timeout = setTimeout((): void => {
      reject(new Error("Timed out waiting for the headshot scene to render!"));
    }, MOUNT_TIMEOUT_MS);

    const store: HeadshotRootStore = root.render(
      <HeadshotScene
        appearance={appearance}
        modelRef={modelRef}
        onCommitted={(): void => {
          clearTimeout(timeout);
          resolve(store);
        }}
      />,
    );
  });
}

async function drawHeadshot(
  renderer: IHeadshotRenderer,
  appearance: PlayerAppearanceDefinition,
  size: number,
): Promise<string | null> {
  const { canvas, camera, modelRef } = renderer;

  const store: HeadshotRootStore = await mountCharacter(renderer, appearance);
  const state = store.getState();

  const model: Group | null = modelRef.current;
  if (!model) {
    return null;
  }

  if (canvas.width !== size || canvas.height !== size) {
    canvas.width = size;
    canvas.height = size;
  }
  state.gl.setPixelRatio(1);
  state.gl.setSize(size, size, false);
  // Transparent surround, so the portrait sits on any background.
  state.gl.setClearColor(0x000000, 0);

  // Procedural studio lighting, matching the character editor's preview. Baked
  // once and kept for the lifetime of the shared renderer.
  if (!state.scene.environment) {
    const pmremGenerator = new PMREMGenerator(state.gl);
    state.scene.environment = pmremGenerator
      .fromScene(new RoomEnvironment(), 0.04)
      .texture;
    pmremGenerator.dispose();
  }

  state.scene.updateMatrixWorld(true);

  // Frame from the model's own bounds rather than from assumptions about how
  // tall its hair is.
  const bounds = new Box3().setFromObject(model);
  aimCamera(
    camera,
    getHeadshotFrame(bounds.max.y, getCharacterHeightScale(appearance)),
  );

  state.gl.render(state.scene, camera);

  return canvas.toDataURL("image/png");
}

/**
 * Render a character's appearance to a small PNG data URL by drawing the real
 * character model offscreen — the same components the game and the character
 * editor render — and reading the canvas back.
 *
 * Returns null if the browser cannot give us a WebGL context, so callers can
 * fall back to a placeholder.
 */
export function renderCharacterHeadshot(
  appearance: PlayerAppearanceDefinition,
  size: number,
): Promise<string | null> {
  const draw = async (): Promise<string | null> => {
    rendererPromise ??= createRenderer();
    const renderer: IHeadshotRenderer | null = await rendererPromise;
    if (!renderer) {
      return null;
    }
    try {
      return await drawHeadshot(renderer, appearance, size);
    } catch (e: unknown) {
      console.error("Failed to render a character headshot:", e);
      return null;
    }
  };

  const run: Promise<string | null> = queue.then(draw, draw);
  queue = run.then(
    (): void => undefined,
    (): void => undefined,
  );
  return run;
}

export default renderCharacterHeadshot;
