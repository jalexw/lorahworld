export class Chunk {
  public readonly chunk_x: number;
  public readonly chunk_y: number;

  public constructor(chunk_x: number, chunk_y: number) {
    this.chunk_x = chunk_x;
    this.chunk_y = chunk_y;
  }
}

export default Chunk;
