// draw-map-party-members.ts
//
// Marks the local player's party members on an overhead map canvas — the
// minimap and the full-screen map — wherever they stand in the local
// player's world: an emerald dot (the party's colour in the chat and on
// the HUD) ringed in white. A member beyond the canvas edge is pinned to
// the rim, fainter, pointing the way, like a rift.

import { pinnedMapPixel, type OverheadMapViewport } from "./map-view";

/** The party's colour on the maps (Tailwind's emerald-400, as in the chat). */
export const PARTY_MEMBER_MARKER_COLOR = "#34d399" as const satisfies string;

/** How far inside the canvas edge a pinned member's marker sits, in CSS pixels. */
export const PARTY_MEMBER_MARKER_INSET_PX = 7 as const satisfies number;

/** Opacity of a member's marker pinned to the rim (they are further off). */
const PINNED_PARTY_MEMBER_MARKER_ALPHA = 0.7 as const satisfies number;

/** A party member's spot on the ground. */
export interface IMapPartyMember {
  x: number;
  z: number;
}

type TPositions = Readonly<Record<string, { position: readonly [number, number, number] } | undefined>>;

/** Where the party's members (besides the local player) stand in this world. Pure. */
export function mapPartyMembers(positions: TPositions, member_uids: ReadonlySet<string>): IMapPartyMember[] {
  const members: IMapPartyMember[] = [];
  for (const uid of member_uids) {
    const position = positions[uid]?.position;
    if (position) {
      members.push({ x: position[0], z: position[2] });
    }
  }
  return members;
}

/**
 * The members' positions to the half block, as a string: what a map
 * subscribes to, so it redraws when a member has moved enough to show —
 * not on every movement broadcast of everyone in the world. Pure.
 */
export function partyMemberPositionsKey(positions: TPositions, member_uids: ReadonlySet<string>): string {
  return mapPartyMembers(positions, member_uids)
    .map(({ x, z }) => `${Math.round(x * 2)},${Math.round(z * 2)}`)
    .join(";");
}

/** Mark every member on a canvas laid out by `view` (CSS-pixel transform set). */
export function drawMapPartyMembers(
  context: CanvasRenderingContext2D,
  view: OverheadMapViewport,
  members: readonly IMapPartyMember[],
): void {
  for (const member of members) {
    const { x, y, pinned } = pinnedMapPixel(view, member.x, member.z, PARTY_MEMBER_MARKER_INSET_PX);
    context.globalAlpha = pinned ? PINNED_PARTY_MEMBER_MARKER_ALPHA : 1;
    context.beginPath();
    context.arc(x, y, 4, 0, Math.PI * 2);
    context.fillStyle = PARTY_MEMBER_MARKER_COLOR;
    context.fill();
    context.lineWidth = 1.5;
    context.strokeStyle = "#FFFFFF";
    context.stroke();
  }
  context.globalAlpha = 1;
}
