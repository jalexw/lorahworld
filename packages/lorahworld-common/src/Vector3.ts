
export interface I3DCoords {
  x: number;
  y: number;
  z: number;
}

export interface IVector3 extends I3DCoords {
  0: number;
  1: number;
  2: number;
  midpoint: (otherPoint: I3DCoords) => IVector3;
  distance: (otherPoint: I3DCoords) => number;
}

export class Vector3 implements IVector3 {
  public get 0(): number {
    return this.x;
  }
  public get 1(): number {
    return this.y;
  }
  public get 2(): number {
    return this.z;
  }
  public readonly x: number;
  public readonly y: number;
  public readonly z: number;

  public constructor(x: number, y: number, z: number) {
    this.x = x;
    this.y = y;
    this.z = z;
  }

  public static distance(point1: I3DCoords, point2: I3DCoords): number {
    const dX = point1.x - point2.x;
    const dY = point1.y - point2.y;
    const dZ = point1.z - point2.z;

    return Math.sqrt((dX * dX) + (dY * dY) + (dZ * dZ));
  }

  public distance(point: I3DCoords): number {
    return Vector3.distance(this, point);
  }

  public static midpoint(point1: I3DCoords, point2: I3DCoords): IVector3 {
    return new Vector3(
      (point1.x + point2.x) / 2,
      (point1.y + point2.y) / 2,
      (point1.z + point2.z) / 2
    )
  }

  public midpoint(point: I3DCoords): IVector3 {
    return Vector3.midpoint(this, point);
  }
}
