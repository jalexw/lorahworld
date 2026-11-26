/**
 * Read the `(value, world?)` arguments shared by the per-world setting
 * commands (setTime, setWeather, setMobSpawning, setInventoryOnDeath,
 * setBuilding, setPvp, setDungeonPortals) into
 * the request object their schemas check. A missing world means "every
 * world": JSON turns an explicitly passed undefined into null, and the
 * schemas' `strict()` refuses an explicit undefined key, so both are left
 * out. Anything else — junk included — is passed on for the schema to
 * reject rather than silently read as "every world".
 */
export function readWorldSettingRequest(
  key: string,
): (args: readonly unknown[]) => Record<string, unknown> {
  return ([value, world]: readonly unknown[]): Record<string, unknown> => ({
    [key]: value,
    ...(world === undefined || world === null ? {} : { world }),
  });
}

export default readWorldSettingRequest;
