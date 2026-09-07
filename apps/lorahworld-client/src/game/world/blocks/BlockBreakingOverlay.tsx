"use client";

import { useEffect, useMemo, useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import { BoxGeometry, Mesh, MeshBasicMaterial } from "three";
import { BLOCK_SIZE, blockCellCenter } from "@lorahworld/common/Blocks";
import useBlockBreakingStore, {
  blockBreakingProgress,
  crackStageForProgress,
  type IBlockBreakingEntry,
} from "@/stores/useBlockBreakingStore";
import { getCrackStageTexture } from "../textures/texture-factory";

extend({ Mesh, MeshBasicMaterial });

/**
 * The crack shell sits a hair outside the block it wraps so its faces never
 * z-fight with the block's own; small enough that it still reads as painted
 * on the block rather than floating around it.
 */
const CRACK_SHELL_SCALE = 1.006;

const UNIT_BOX = new BoxGeometry(BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);

interface IBlockCrackShellProps {
  uid: string;
  entry: IBlockBreakingEntry;
}

/**
 * The cracks on one block being broken: a translucent cube draped over the
 * block, its texture swapped through the destroy stages as the break's
 * progress (measured from the store's start time, on the frame loop, with
 * no React re-render) advances.
 */
function BlockCrackShell({ uid, entry }: IBlockCrackShellProps): ReactElement {
  const shownStageRef = useRef<number>(-1);

  const material = useMemo((): MeshBasicMaterial => {
    const created = new MeshBasicMaterial({
      map: getCrackStageTexture(0),
      transparent: true,
      // The shell's back faces would otherwise darken the block's far side
      // through its own cracks; drawing only the front keeps the cracks on
      // the faces actually seen
      depthWrite: false,
      // Draw after the opaque block so the cracks land on top of its faces
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    return created;
  }, []);
  useEffect(() => {
    return (): void => {
      material.dispose();
    };
  }, [material]);

  useFrame((): void => {
    const stage: number = crackStageForProgress(
      blockBreakingProgress(entry, performance.now()),
    );
    if (stage === shownStageRef.current) {
      return;
    }
    shownStageRef.current = stage;
    material.map = getCrackStageTexture(stage);
    material.needsUpdate = true;
  });

  const [x, y, z] = entry.position;
  return (
    <mesh
      name={`block-cracks-${uid}`}
      geometry={UNIT_BOX}
      material={material}
      position={[blockCellCenter(x), blockCellCenter(y), blockCellCenter(z)]}
      scale={CRACK_SHELL_SCALE}
      renderOrder={1}
    />
  );
}

/**
 * Minecraft-style breaking animation: cracks spreading over every block
 * anyone in the world is in the middle of breaking — the local player's
 * (started the instant they press the button, paced by the shared break
 * time) and other players' (from blockBreakingStarted events). One shell per
 * entry in the block breaking store; the store changes only on start/stop,
 * the per-frame stage swap happens inside each shell.
 */
export default function BlockBreakingOverlay(): ReactElement {
  const breaking = useBlockBreakingStore((store) => store.breaking);
  return (
    <group>
      {Object.entries(breaking).map(
        ([uid, entry]): ReactElement => (
          <BlockCrackShell key={uid} uid={uid} entry={entry} />
        ),
      )}
    </group>
  );
}
