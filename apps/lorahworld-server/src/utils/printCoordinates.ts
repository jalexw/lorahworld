export default function printVector(vector: [number, number, number]): string {
  return `(${vector[0].toFixed(2)}, ${vector[1].toFixed(2)}, ${vector[2].toFixed(2)})`;
}
