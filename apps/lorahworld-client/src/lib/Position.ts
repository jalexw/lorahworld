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

  public static fromVectorTuple(vector: [number, number, number]): Position {
    if (
      !Array.isArray(vector) ||
      vector.length !== 3 ||
      !vector.every((v) => typeof v === "number")
    ) {
      throw new TypeError(
        "Expected first argument to be a tuple of 3 numbers!",
      );
    }
    return new Position(vector[0], vector[1], vector[2]);
  }
}

export default Position;
