"use client";

import { useMemo, useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import { Group, Sprite, SpriteMaterial, Vector3 } from "three";
import { getNpcTypeDefinition, type ServerNpcState } from "@lorahworld/common/Npcs";
import CharacterModel from "@/game/character/CharacterModel";
import MobRigAnimator from "@/game/world/mobs/MobRigAnimator";
import type { ICharacterMovementSnapshot } from "@/game/hooks/useCharacterAnimationsController";
import useShadowCasterRoot from "@/game/world/atmosphere/lights/useShadowCasterRoot";
import { characterContactShadowRadius, useContactShadow } from "@/game/world/contact-shadows";
import { getDressedRigHealthBarHeight } from "@/game/equipment/rig-headroom";
import usePlayerMovementsStore from "@/stores/usePlayerMovementsStore";
import { npcDesiredYaw, turnYawTowards } from "@/game/npcs/npc-facing";
import { npcTagScale } from "@/game/npcs/npc-tag-scale";
import type { TNpcMarker } from "@/game/npcs/npc-quest-marker";
import {
  NPC_NAME_TAG_PIXELS,
  npcNameTagTexture,
  npcQuestMarkerTexture,
} from "./npc-tag-textures";

extend({ Group, Sprite, SpriteMaterial });

/** How wide the name tag floats in the world (its height follows the canvas's aspect). */
const NAME_TAG_WIDTH = 2.2 as const satisfies number;
/** How big the quest marker is, and how far over the name tag it bobs. */
const QUEST_MARKER_SIZE = 0.62 as const satisfies number;
const QUEST_MARKER_RISE = 0.75 as const satisfies number;

/** The name tag's height in the world at full size. */
const NAME_TAG_HEIGHT: number = (NAME_TAG_WIDTH * NPC_NAME_TAG_PIXELS.height) / NPC_NAME_TAG_PIXELS.width;

/** An NPC standing still: their idle clip plays. */
const STANDING: ICharacterMovementSnapshot = { velocity: [0, 0, 0] };

export interface NpcCharacterProps {
  npc: ServerNpcState;
  /** The local player (whom they turn to look at when near). */
  uid: string;
  /** What they have for the player: a gold "!" (to offer), "?" (a quest to take back), or nothing. */
  marker: TNpcMarker;
}

/**
 * One NPC: the player character rig in their type's look and outfit,
 * holding their item, idling where they stand — turning to look at the
 * local player who comes near and back again (`npc-facing.ts`) — under a
 * name tag, with a bobbing gold "!" while the player's step is to talk to
 * them or they have a quest on offer, or a "?" while they wait for one the
 * player has done.
 */
export default function NpcCharacter({ npc, uid, marker: mark }: NpcCharacterProps): ReactElement {
  const definition = getNpcTypeDefinition(npc.npc_type_id);
  const rootRef = useRef<Group | null>(null);
  const modelRef = useRef<Group | null>(null);
  const markerRef = useRef<Sprite | null>(null);
  const nameTagRef = useRef<Sprite | null>(null);
  const tagWorldRef = useRef<Vector3>(new Vector3());
  const heldItemCarryWeightRef = useRef<number>(1);
  const movementRef = useRef<ICharacterMovementSnapshot | null>(STANDING);
  const yawRef = useRef<number>(npc.facing_yaw);
  useShadowCasterRoot(modelRef);
  useContactShadow(modelRef, characterContactShadowRadius(definition.appearance));

  const tagHeight: number = useMemo(
    () => getDressedRigHealthBarHeight(definition.appearance, definition.equipment) + 0.15,
    [definition],
  );
  const nameTag = useMemo(() => npcNameTagTexture(definition.display_name, definition.title), [definition]);
  const marker = useMemo(() => (mark ? npcQuestMarkerTexture(mark) : null), [mark]);

  useFrame((state, delta): void => {
    const root = rootRef.current;
    if (!root) {
      return;
    }
    const player = usePlayerMovementsStore.getState().player_positions[uid]?.position ?? null;
    yawRef.current = turnYawTowards(yawRef.current, npcDesiredYaw(npc.position, npc.facing_yaw, player), delta);
    root.rotation.y = yawRef.current;
    // The tags keep their size on screen up close (npc-tag-scale.ts)
    const tagWorld = tagWorldRef.current.set(npc.position[0], npc.position[1] + tagHeight, npc.position[2]);
    const scale: number = npcTagScale(state.camera.position.distanceTo(tagWorld));
    nameTagRef.current?.scale.set(NAME_TAG_WIDTH * scale, NAME_TAG_HEIGHT * scale, 1);
    if (markerRef.current) {
      markerRef.current.scale.set(QUEST_MARKER_SIZE * scale, QUEST_MARKER_SIZE * scale, 1);
      markerRef.current.position.y =
        tagHeight + (QUEST_MARKER_RISE + Math.sin(state.clock.elapsedTime * 2.6) * 0.08) * scale;
    }
  });

  return (
    <group ref={rootRef} position={npc.position} rotation={[0, npc.facing_yaw, 0]}>
      <CharacterModel
        ref={modelRef}
        appearance={definition.appearance}
        equipment={definition.equipment}
        heldItemTypeId={definition.held_item_type_id ?? null}
        heldItemCarryWeightRef={heldItemCarryWeightRef}
      />
      <MobRigAnimator
        modelRef={modelRef}
        movementRef={movementRef}
        appearance={definition.appearance}
        heldItemCarryWeightRef={heldItemCarryWeightRef}
      />
      {nameTag && (
        <sprite ref={nameTagRef} position={[0, tagHeight, 0]} scale={[NAME_TAG_WIDTH, NAME_TAG_HEIGHT, 1]}>
          <spriteMaterial map={nameTag} transparent depthWrite={false} />
        </sprite>
      )}
      {marker && (
        <sprite ref={markerRef} position={[0, tagHeight + QUEST_MARKER_RISE, 0]} scale={[QUEST_MARKER_SIZE, QUEST_MARKER_SIZE, 1]}>
          <spriteMaterial map={marker} transparent depthWrite={false} />
        </sprite>
      )}
    </group>
  );
}
