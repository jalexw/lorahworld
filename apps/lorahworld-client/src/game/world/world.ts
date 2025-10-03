import Position from "@/lib/Position";

export class World {

  public static get origin(): Position {
    return new Position(0, 0, 0);
  }

  public get origin(): Position {
    return World.origin;
  }
}

export default World;
