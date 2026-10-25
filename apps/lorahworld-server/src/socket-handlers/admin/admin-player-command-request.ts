/**
 * Shape a healPlayer / giveItem / grantSkillExperience / grantLoadout /
 * setGodMode / setGameMode request for its strict schema: a missing
 * request (the client sent only the acknowledgement) reads as an empty one,
 * and a null / undefined target (an explicit undefined survives as null
 * through some serializers) is dropped rather than rejected.
 */
export function readAdminPlayerCommandRequest([
  request,
]: readonly unknown[]): unknown {
  if (request === undefined) {
    return {};
  }
  if (typeof request !== "object" || request === null) {
    return request;
  }
  const { target, ...rest } = request as Record<string, unknown>;
  return target === undefined || target === null ? rest : { ...rest, target };
}

export default readAdminPlayerCommandRequest;
