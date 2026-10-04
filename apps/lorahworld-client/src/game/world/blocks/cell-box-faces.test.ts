import { describe, expect, it } from "bun:test";
import { BoxGeometry, Vector3 } from "three";
import { BOX_FACES, CellBoxBuilder, cellFaceUv } from "./cell-box-faces";

describe("cell box faces", () => {
  it("maps a full cell's faces exactly as BoxGeometry maps a unit cube's", () => {
    // BoxGeometry is centred; standing shapes have their floor at y = 0
    const cube = new BoxGeometry(1, 1, 1);
    cube.translate(0, 0.5, 0);
    const position = cube.getAttribute("position");
    const uv = cube.getAttribute("uv");
    expect(cube.groups).toHaveLength(BOX_FACES.length);
    cube.groups.forEach((group, face_index) => {
      const face = BOX_FACES[face_index]!;
      const index = cube.getIndex()!;
      for (let i = group.start; i < group.start + group.count; i++) {
        const vertex = index.getX(i);
        const [u, v] = cellFaceUv(face, [position.getX(vertex), position.getY(vertex), position.getZ(vertex)]);
        expect(u).toBeCloseTo(uv.getX(vertex), 6);
        expect(v).toBeCloseTo(uv.getY(vertex), 6);
      }
    });
  });

  it("winds every face to look outwards, and emits only the faces asked for", () => {
    const geometry = new CellBoxBuilder()
      .box([-0.5, 0, 0], [0.5, 0.5, 0.5], ["+x", "-y", "+z"])
      .box([-0.25, 0.5, -0.5], [0.25, 1, 0])
      .build();
    const position = geometry.getAttribute("position");
    const normal = geometry.getAttribute("normal");
    expect(position.count).toBe((3 + 6) * 6);
    for (let i = 0; i < position.count; i += 3) {
      const [a, b, c] = [i, i + 1, i + 2].map(
        (k) => new Vector3(position.getX(k), position.getY(k), position.getZ(k)),
      ) as [Vector3, Vector3, Vector3];
      const facing = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
      expect(facing.dot(new Vector3(normal.getX(i), normal.getY(i), normal.getZ(i)))).toBeCloseTo(1, 6);
    }
  });

  it("gives a part of a face the part of the texture a whole face would show there", () => {
    // The top half of the front face shows the top half of the texture
    const geometry = new CellBoxBuilder().box([-0.5, 0.5, -0.5], [0.5, 1, 0], ["+z"]).build();
    const uv = geometry.getAttribute("uv");
    for (let i = 0; i < uv.count; i++) {
      expect(uv.getY(i)).toBeGreaterThanOrEqual(0.5);
      expect(uv.getY(i)).toBeLessThanOrEqual(1);
    }
  });
});
