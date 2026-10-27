/** Stack size for building blocks and other bulk items, Minecraft-style. */
export const BULK_ITEM_MAX_STACK_SIZE = 64 as const satisfies number;

/** Tools and weapons take a whole slot each. */
export const TOOL_ITEM_MAX_STACK_SIZE = 1 as const satisfies number;

/** Potions and the flasks they are brewed in: a satchel's worth to a slot. */
export const POTION_MAX_STACK_SIZE = 16 as const satisfies number;
