/** Generate a terrain UUID that is not already in use */
export default function generateUniqueTerrainId(
  isTerrainIdTaken: (terrain_id: string) => boolean,
): string {
  let unique_id: string = crypto.randomUUID();
  while (isTerrainIdTaken(unique_id)) {
    unique_id = crypto.randomUUID();
  }
  return unique_id;
}
