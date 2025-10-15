export default function generateRandomSpawnLocation(): [
  number,
  number,
  number,
] {
  const spawn_location: [number, number, number] = [
    Math.random() * 8 - 4,
    0,
    Math.random() * 8,
  ];
  return spawn_location;
}
