// fence-block-types.ts
//
// The fence: a post in the middle of its cell whose rails run on to the
// fence beside it on every side, so a line of them — round a paddock, a
// garden, a well — is one fence with its corners and crossings joined up,
// and a fence that meets a wall (a solid cube) runs its rails into it. The
// rails are worked out from the neighbours, not stored: placing or breaking
// one fence rejoins the line round it (`fence-joins.ts` says which sides
// join; the client's fence-rails module draws them). Solid as its whole
// cell like the drawbridge's railing, so it pens a body in a block high —
// no animal steps over it. Two of them: the oak fence of the paddocks, and
// the white picket fence of a cottage garden (its own shape, `picket_fence`:
// pointed white pickets between its posts); the two join one another.

import type { BlockType, IBlockTypeDefinition } from "./BlockType";

export const FENCE_BLOCK_TYPES = ["OAK_FENCE", "WHITE_PICKET_FENCE"] as const satisfies readonly BlockType[];

export type FenceBlockType = (typeof FENCE_BLOCK_TYPES)[number];

export function isFenceBlockType(block_type: BlockType): block_type is FenceBlockType {
  return (FENCE_BLOCK_TYPES as readonly BlockType[]).includes(block_type);
}

/** Bare-hand seconds to break a fence: lighter joinery than the planks it is made of. */
export const FENCE_HARDNESS = 1.5 as const satisfies number;

export const FENCE_BLOCK_TYPE_DEFINITIONS: Record<FenceBlockType, IBlockTypeDefinition> = {
  OAK_FENCE: {
    block_type: "OAK_FENCE",
    display_name: "Oak Fence",
    description:
      "An oak post with two rails that run on to the next fence beside it — round a corner, through a crossing, into a wall. Pens in sheep and keeps out deer: nothing steps over it.",
    shape: "fence",
    solid: true,
    material: "wood",
    hardness: FENCE_HARDNESS,
  },
  WHITE_PICKET_FENCE: {
    block_type: "WHITE_PICKET_FENCE",
    display_name: "White Picket Fence",
    description:
      "Pointed pickets of birch painted white, on rails that run on to the next fence beside it — round a cottage garden, along a lane. As good as an oak fence at keeping the rabbits out of the lettuces, and far prettier.",
    shape: "picket_fence",
    solid: true,
    material: "wood",
    hardness: FENCE_HARDNESS,
  },
};
