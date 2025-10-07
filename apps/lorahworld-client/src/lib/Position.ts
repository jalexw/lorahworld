import { Vector3 } from "three";

export class Position extends Vector3 {
  constructor(x: number, y: number, z: number) {
    super(x, y, z);
  }

  public static get origin(): Position {
    return new Position(0, 0, 0);
  }

  public static fromVector3(vector: Vector3): Position {
    return new Position(vector.x, vector.y, vector.z);
  }
}

export default Position;
