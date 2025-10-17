// ChunkCoordinates.ts
//
// Note that the y dimension for chunk coordinates is the z dimension in the rendered game

export interface IInitChunkCoordinatesOpts {
  chunk_x: number;
  chunk_y: number;
  chunk_size: number;
}

export class ChunkCoordinates {
  private readonly _chunk_x: number;
  private readonly _chunk_y: number;
  private readonly _chunk_size: number;

  public constructor({
    chunk_x,
    chunk_y,
    chunk_size,
  }: IInitChunkCoordinatesOpts) {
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
}

export default ChunkCoordinates;
