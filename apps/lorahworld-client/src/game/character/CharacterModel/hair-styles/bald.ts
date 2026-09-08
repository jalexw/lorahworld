import type { HairStyleDefinition } from "./HairStyleDefinition";

export const bald: HairStyleDefinition = {
  id: "bald",
  label: "Bald",
  description: "No hair at all.",
  getGeometry: (): null => null,
};

export default bald;
