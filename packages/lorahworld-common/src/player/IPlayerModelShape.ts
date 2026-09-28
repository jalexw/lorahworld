import type { IVector3 } from "@/Vector3";
import type { RigProportions } from "./rig/RigProportions";

/**
 * The rest-pose joints of the character rig, in rig units (height scale 1),
 * with the feet on the ground at y = 0 and the character facing +z. Every
 * joint the animation clips pivot, plus a few body landmarks the game
 * measures against (see `character-metrics.ts`), and the proportions the
 * joints were laid out from — which is where the client's body-part meshes
 * take their thickness from.
 */
export interface IPlayerModelShape {
  /** The proportions this shape was built from. */
  rig: RigProportions;
  head: IVector3;
  footLeft: IVector3;
  footRight: IVector3;
  ankleLeft: IVector3;
  ankleRight: IVector3;
  kneeLeft: IVector3;
  kneeRight: IVector3;
  hipLeft: IVector3;
  hipRight: IVector3;
  torsoBottom: IVector3;
  torsoTop: IVector3;
  shoulderLeft: IVector3;
  shoulderRight: IVector3;
  elbowLeft: IVector3;
  elbowRight: IVector3;
  handLeft: IVector3;
  handRight: IVector3;
  /** The middle of the torso — where a thrown item leaves the body. */
  torsoCenter: IVector3;
  /**
   * The chest, two thirds of the way up the torso — where a cast leaves the
   * caster and where the third-person aim ray starts.
   */
  chest: IVector3;
  /** The eyes, on the unscaled head (head space eye sockets at the head joint). */
  eyes: IVector3;
  /** The top of the unscaled head sphere: the rig's standing height. */
  top: IVector3;
}
