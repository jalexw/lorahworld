// ChunkCoordinates.ts
//
// Note that the y dimension for chunk coordinates is the z dimension in the rendered game

export interface IInitChunkCoordinatesOpts {
  chunk_x: number;
  chunk_y: number;
  chunk_size: number;
}

export type ChunkId = `(${number},${number})`;

export class ChunkCoordinates {
  private readonly _chunk_x: number;
  private readonly _chunk_y: number;
  private readonly _chunk_size: number;

  public constructor({
    chunk_x,
    chunk_y,
    chunk_size,
  }: IInitChunkCoordinatesOpts) {
    if (typeof chunk_x !== "number" || typeof chunk_y !== "number") {
      throw new TypeError("Expected 'chunk_x' and 'chunk_y' to be numbers!");
    }
    if (!Number.isInteger(chunk_x) || !Number.isInteger(chunk_y)) {
      throw new TypeError("Expected 'chunk_x' and 'chunk_y' to be integers!");
    }
    if (typeof chunk_size !== "number") {
      throw new TypeError("Expected 'chunk_size' to be a number!");
    }

    this._chunk_x = chunk_x;
    this._chunk_y = chunk_y;
    this._chunk_size = chunk_size;
  }

  public static fromWorldPositionTuple(
    position: [number, number, number],
    chunk_size: number,
  ): ChunkCoordinates {
    return new ChunkCoordinates({
      chunk_x: Math.floor(position[0] / chunk_size),
      chunk_y: Math.floor(position[2] / chunk_size),
      chunk_size,
    });
  }

  public get x(): number {
    return this._chunk_x;
  }

  public get y(): number {
    return this._chunk_y;
  }

  public get chunk_size(): number {
    return this._chunk_size;
  }

  public get chunk_id(): `(${number},${number})` {
    return `(${this.x},${this.y})`;
  }
}

export default ChunkCoordinates;
