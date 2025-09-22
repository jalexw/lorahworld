
interface IAngleMeasurement {
  radians: number;
  degrees: number;
}

export class Radians implements IAngleMeasurement {
  private rad: number;

  public constructor(rad: number) {
    this.rad = rad;
  }

  public static fromRadians(rad: number): Radians {
    return new Radians(rad)
  }

  public static fromDegrees(degrees: number): Radians {
    return new Radians(degrees * Math.PI / 180)
  }

  public get radians(): number {
    return this.rad;
  }

  public get degrees(): number {
    return Degrees.fromRadians(this.rad).degrees;
  }
}

export class Degrees implements IAngleMeasurement {
  private _degrees: number;

  public constructor(degrees: number) {
    this._degrees = degrees;
  }

  public static fromRadians(rad: number): Degrees {
    return new Degrees(rad * 180 / Math.PI)
  }

  public static fromDegrees(degrees: number): Degrees {
    return new Degrees(degrees);
  }

  public get degrees(): number {
    return this._degrees
  }

  public get radians(): number {
    return Radians.fromDegrees(this._degrees).radians;
  }
}
