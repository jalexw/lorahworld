/**
 * Scene-graph name of the group holding a character's whole rendered rig (the
 * uniformly height-scaled group inside CharacterModel). Lives in its own
 * module so scene-measuring code — and its tests — can name the rig without
 * importing the React component tree.
 */
export const CHARACTER_RIG_NAME = "characterRig" as const satisfies string;

export default CHARACTER_RIG_NAME;
