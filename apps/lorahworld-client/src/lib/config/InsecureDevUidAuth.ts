import "server-only";

function isValidEnvironmentForInsecureDevUid(): boolean {
  return process.env.NODE_ENV === "development" || process.env.NODE_ENV === "test";
}

/**
 * Whether the connect screen may offer insecure dev identity entry (manual
 * self-declared Player UID, no auth server). Requires both a development build
 * and an explicit env opt-in, mirroring the game server's
 * DANGEROUSLY_ALLOW_INSECURE_UID_AUTH flag.
 */
export default function isInsecureDevUidAuthAllowed(): boolean {
  return (
    isValidEnvironmentForInsecureDevUid() ||
    process.env.DANGEROUSLY_ALLOW_INSECURE_UID_AUTH === "true"
  );
}
