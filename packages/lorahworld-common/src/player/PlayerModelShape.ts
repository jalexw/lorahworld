import { type IVector3, Vector3 } from "@/Vector3";
import type { IPlayerModelShape } from "./IPlayerModelShape";

export class PlayerModelShape implements IPlayerModelShape {
  private static readonly footDistanceFromCenter: number = 0.3;
  private static readonly shinLength: number = 0.3;
  private static readonly femurLength: number = 0.3;
  private static readonly torsoLength: number = 1.2;
  private static readonly shoulderDistanceFromCenter: number = 0.52;
  private static readonly shoulderDistanceBelowTorsoTop: number = 0.265;
  private static readonly armLength: number = 0.47;
  private static readonly forearmLength: number = 0.45;
  private static readonly tPoseShoulderAngle: number = 65;
  private static readonly footHeightAboveGround: number = 0.0;
  private static readonly ankleHeightAboveGround: number = 0.2;

  private static get hipHeight(): number {
    return (
      PlayerModelShape.ankleHeightAboveGround +
      PlayerModelShape.shinLength +
      PlayerModelShape.femurLength
    );
  }

  public get footLeft(): IVector3 {
    return new Vector3(-1 * PlayerModelShape.footDistanceFromCenter, 0, 0);
  }

  public get footRight(): IVector3 {
    return new Vector3(PlayerModelShape.footDistanceFromCenter, 0, 0);
  }

  public get ankleLeft(): IVector3 {
    const footLeft = this.footLeft;
    return new Vector3(footLeft.x, footLeft.y + PlayerModelShape.ankleHeightAboveGround, footLeft.z);
  }

  public get ankleRight(): IVector3 {
    const footRight = this.footRight;
    return new Vector3(footRight.x, footRight.y + PlayerModelShape.ankleHeightAboveGround, footRight.z);
  }

  public get kneeLeft(): IVector3 {
    const ankleLeft: IVector3 = this.ankleLeft;
    return new Vector3(ankleLeft.x, ankleLeft.y + PlayerModelShape.shinLength, 0.0);
  }

  public get kneeRight(): IVector3 {
    const ankleRight: IVector3 = this.ankleRight;
    return new Vector3(ankleRight.x, ankleRight.y + PlayerModelShape.shinLength, 0.0);
  }

  public get hipLeft(): IVector3 {
    const kneeLeft: IVector3 = this.kneeLeft;
    return new Vector3(kneeLeft.x, PlayerModelShape.hipHeight, 0.0);
  }

  public get hipRight(): IVector3 {
    const kneeRight: IVector3 = this.kneeRight;

    return new Vector3(kneeRight.x, PlayerModelShape.hipHeight, 0.0);
  }

  public get torsoBottom(): IVector3 {
    return this.hipLeft.midpoint(this.hipRight);
  }

  public get torsoTop(): IVector3 {
    const torsoBottom: IVector3 = this.torsoBottom;
    return new Vector3(
      torsoBottom.x,
      torsoBottom.y + PlayerModelShape.torsoLength,
      torsoBottom.z,
    );
  }

  public get head(): IVector3 {
    const torsoTop: IVector3 = this.torsoTop;
    return new Vector3(torsoTop.x, torsoTop.y + 0.2, torsoTop.z);
  }

  public get shoulderLeft(): IVector3 {
    const torsoTop: IVector3 = this.torsoTop;
    const shoulderDistance: number =
      PlayerModelShape.shoulderDistanceFromCenter;
    return new Vector3(0 - shoulderDistance, torsoTop.y - PlayerModelShape.shoulderDistanceBelowTorsoTop, torsoTop.z);
  }

  public get shoulderRight(): IVector3 {
    const torsoTop: IVector3 = this.torsoTop;
    const shoulderDistance: number =
      PlayerModelShape.shoulderDistanceFromCenter;
    return new Vector3(shoulderDistance, torsoTop.y - PlayerModelShape.shoulderDistanceBelowTorsoTop, torsoTop.z);
  }

  private get elbowXOffset(): number {
    const angleRads: number =
      (PlayerModelShape.tPoseShoulderAngle / 180) * Math.PI;
    return Math.cos(angleRads) * PlayerModelShape.armLength;
  }

  private get elbowYOffset(): number {
    const angleRads: number =
      (PlayerModelShape.tPoseShoulderAngle / 180) * Math.PI;
    return Math.sin(angleRads) * PlayerModelShape.armLength;
  }

  public get elbowLeft(): IVector3 {
    const shoulderLeft: IVector3 = this.shoulderLeft;
    const shoulderDistance: number =
      PlayerModelShape.shoulderDistanceFromCenter;
    return new Vector3(
      0 - shoulderDistance - this.elbowXOffset,
      shoulderLeft.y - this.elbowYOffset,
      shoulderLeft.z,
    );
  }

  public get elbowRight(): IVector3 {
    const shoulderRight: IVector3 = this.shoulderRight;
    const shoulderDistance: number =
      PlayerModelShape.shoulderDistanceFromCenter;
    return new Vector3(
      shoulderDistance + this.elbowXOffset,
      shoulderRight.y - this.elbowYOffset,
      shoulderRight.z,
    );
  }

  public get handLeft(): IVector3 {
    const elbowLeft: IVector3 = this.elbowLeft;
    return new Vector3(
      elbowLeft.x,
      elbowLeft.y - PlayerModelShape.forearmLength,
      elbowLeft.z,
    );
  }

  public get handRight(): IVector3 {
    const elbowRight: IVector3 = this.elbowRight;
    return new Vector3(
      elbowRight.x,
      elbowRight.y - PlayerModelShape.forearmLength,
      elbowRight.z,
    );
  }

  public constructor() {}
}

export default PlayerModelShape;
