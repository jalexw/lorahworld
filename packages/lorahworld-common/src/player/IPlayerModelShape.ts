import type { IVector3 } from "@/Vector3";

export interface IPlayerModelShape {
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
}
