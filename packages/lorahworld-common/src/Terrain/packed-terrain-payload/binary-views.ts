// binary-views.ts
//
// Reading the binary sections of a packed terrain payload however they
// arrive: an ArrayBuffer (Socket.IO in a browser), a Buffer (Socket.IO under
// Node — often a slice of a shared pool at an offset the element size does
// not divide) or the typed array itself (handed over in process).

/** Binary data as a packed payload carries it. */
export type TBinaryData = ArrayBuffer | ArrayBufferView;

type TTypedArrayConstructor<T> = {
  readonly BYTES_PER_ELEMENT: number;
  new (buffer: ArrayBuffer, byteOffset: number, length: number): T;
};

function viewBinaryAs<T>(data: TBinaryData, Ctor: TTypedArrayConstructor<T>): T {
  const bytes: number = Ctor.BYTES_PER_ELEMENT;
  if (data.byteLength % bytes !== 0) {
    throw new TypeError(
      `Expected binary data in whole ${bytes}-byte elements (got ${data.byteLength} bytes)`,
    );
  }
  const length: number = data.byteLength / bytes;
  if (!ArrayBuffer.isView(data)) {
    return new Ctor(data, 0, length);
  }
  if (data.byteOffset % bytes === 0 && data.buffer instanceof ArrayBuffer) {
    return new Ctor(data.buffer, data.byteOffset, length);
  }
  // Unaligned (or shared) memory: copy the bytes out first
  const copy = new Uint8Array(data.byteLength);
  copy.set(new Uint8Array(data.buffer, data.byteOffset, data.byteLength));
  return new Ctor(copy.buffer, 0, length);
}

export function binaryAsInt32Array(data: TBinaryData): Int32Array<ArrayBuffer> {
  return viewBinaryAs(data, Int32Array);
}

export function binaryAsInt16Array(data: TBinaryData): Int16Array<ArrayBuffer> {
  return viewBinaryAs(data, Int16Array);
}

export function binaryAsUint16Array(data: TBinaryData): Uint16Array<ArrayBuffer> {
  return viewBinaryAs(data, Uint16Array);
}
