import { type IVector3, Vector3 } from "@/Vector3";
import type { BodyType } from "./valid-body-types";
import type { IPlayerModelShape } from "./IPlayerModelShape";
import type { RigProportions } from "./rig/RigProportions";
import { getRigProportions, resolveRigProportions } from "./rig/registry";
import type { RigStyleId } from "./rig/RigStyleId";

export interface PlayerModelShapeOptions {
  /**
   * Body type shaping the rig's silhouette. The `male` build is the classic
   * rig; `female` narrows the shoulder line so the arms hang closer to the
   * torso (the client's mesh shaping — slimmer deltoids, a softer chest
   * taper — reads the same option). Defaults to `male`.
   */
  bodyType?: BodyType;
  /**
   * The rig style (set of proportions) to lay the joints out with; see
   * `rig/`. Defaults to the classic rig. Give either this or `proportions`.
   */
  rigStyle?: RigStyleId;
  /** Explicit proportions, for tests and tools; overrides `rigStyle`. */
  proportions?: RigProportions;
}

/**
 * Lays the rig's joints out from a set of {@link RigProportions}. Joint
 * heights depend only on the proportions, never on the body type (which
 * only moves the shoulders in or out), so a body type never changes physics
 * or combat.
 */
export class PlayerModelShape implements IPlayerModelShape {
  public readonly rig: RigProportions;
  private readonly shoulderDistanceFromCenter: number;

  public constructor({
    bodyType = "male",
    rigStyle,
    proportions,
  }: PlayerModelShapeOptions = {}) {
    this.rig =
      proportions ??
      (rigStyle !== undefined
        ? getRigProportions(rigStyle)
        : resolveRigProportions(undefined));
    this.shoulderDistanceFromCenter =
      this.rig.joints.shoulderDistanceFromCenter[bodyType];
  }

  private get hipHeight(): number {
    const { ankleHeightAboveGround, shinLength, femurLength } = this.rig.joints;
    return ankleHeightAboveGround + shinLength + femurLength;
  }

  public get footLeft(): IVector3 {
    return new Vector3(-1 * this.rig.joints.footDistanceFromCenter, 0, 0);
  }

  public get footRight(): IVector3 {
    return new Vector3(this.rig.joints.footDistanceFromCenter, 0, 0);
  }

  public get ankleLeft(): IVector3 {
    const footLeft = this.footLeft;
    return new Vector3(
      footLeft.x,
      footLeft.y + this.rig.joints.ankleHeightAboveGround,
      footLeft.z,
    );
  }

  public get ankleRight(): IVector3 {
    const footRight = this.footRight;
    return new Vector3(
      footRight.x,
      footRight.y + this.rig.joints.ankleHeightAboveGround,
      footRight.z,
    );
  }

  public get kneeLeft(): IVector3 {
    const ankleLeft: IVector3 = this.ankleLeft;
    return new Vector3(ankleLeft.x, ankleLeft.y + this.rig.joints.shinLength, 0.0);
  }

  public get kneeRight(): IVector3 {
    const ankleRight: IVector3 = this.ankleRight;
    return new Vector3(ankleRight.x, ankleRight.y + this.rig.joints.shinLength, 0.0);
  }

  public get hipLeft(): IVector3 {
    return new Vector3(this.kneeLeft.x, this.hipHeight, 0.0);
  }

  public get hipRight(): IVector3 {
    return new Vector3(this.kneeRight.x, this.hipHeight, 0.0);
  }

  public get torsoBottom(): IVector3 {
    return this.hipLeft.midpoint(this.hipRight);
  }

  public get torsoTop(): IVector3 {
    const torsoBottom: IVector3 = this.torsoBottom;
    return new Vector3(
      torsoBottom.x,
      torsoBottom.y + this.rig.joints.torsoLength,
      torsoBottom.z,
    );
  }

  public get torsoCenter(): IVector3 {
    return this.torsoBottom.midpoint(this.torsoTop);
  }

  public get chest(): IVector3 {
    const torsoBottom: IVector3 = this.torsoBottom;
    return new Vector3(
      torsoBottom.x,
      torsoBottom.y + (this.rig.joints.torsoLength * 2) / 3,
      torsoBottom.z,
    );
  }

  public get head(): IVector3 {
    const torsoTop: IVector3 = this.torsoTop;
    return new Vector3(
      torsoTop.x,
      torsoTop.y + this.rig.joints.headJointAboveTorsoTop,
      torsoTop.z,
    );
  }

  public get eyes(): IVector3 {
    const head: IVector3 = this.head;
    return new Vector3(
      head.x,
      head.y + this.rig.head.scale * this.rig.head.eyeHeightAboveCenter,
      head.z,
    );
  }

  public get top(): IVector3 {
    const head: IVector3 = this.head;
    return new Vector3(
      head.x,
      head.y + this.rig.head.scale * this.rig.head.radius,
      head.z,
    );
  }

  public get shoulderLeft(): IVector3 {
    const torsoTop: IVector3 = this.torsoTop;
    return new Vector3(
      0 - this.shoulderDistanceFromCenter,
      torsoTop.y - this.rig.joints.shoulderDistanceBelowTorsoTop,
      torsoTop.z,
    );
  }

  public get shoulderRight(): IVector3 {
    const torsoTop: IVector3 = this.torsoTop;
    return new Vector3(
      this.shoulderDistanceFromCenter,
      torsoTop.y - this.rig.joints.shoulderDistanceBelowTorsoTop,
      torsoTop.z,
    );
  }

  private get tPoseShoulderAngleRadians(): number {
    return (this.rig.joints.tPoseShoulderAngleDegrees / 180) * Math.PI;
  }

  private get elbowXOffset(): number {
    return Math.cos(this.tPoseShoulderAngleRadians) * this.rig.joints.armLength;
  }

  private get elbowYOffset(): number {
    return Math.sin(this.tPoseShoulderAngleRadians) * this.rig.joints.armLength;
  }

  public get elbowLeft(): IVector3 {
    const shoulderLeft: IVector3 = this.shoulderLeft;
    return new Vector3(
      0 - this.shoulderDistanceFromCenter - this.elbowXOffset,
      shoulderLeft.y - this.elbowYOffset,
      shoulderLeft.z,
    );
  }

  public get elbowRight(): IVector3 {
    const shoulderRight: IVector3 = this.shoulderRight;
    return new Vector3(
      this.shoulderDistanceFromCenter + this.elbowXOffset,
      shoulderRight.y - this.elbowYOffset,
      shoulderRight.z,
    );
  }

  public get handLeft(): IVector3 {
    const elbowLeft: IVector3 = this.elbowLeft;
    return new Vector3(
      elbowLeft.x,
      elbowLeft.y - this.rig.joints.forearmLength,
      elbowLeft.z,
    );
  }

  public get handRight(): IVector3 {
    const elbowRight: IVector3 = this.elbowRight;
    return new Vector3(
      elbowRight.x,
      elbowRight.y - this.rig.joints.forearmLength,
      elbowRight.z,
    );
  }
}

export default PlayerModelShape;
