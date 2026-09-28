/**
 * The props every head-worn wearable model takes: the colour the item is
 * drawn in (its dye, or the wearable's default — resolved by the rig from
 * the worn item through `getWornItemColor`). Models render in head space
 * inside the rig's `Head` (see `wearables/wizard-hat-geometry.ts`).
 */
export interface WearableModelProps {
  color: string;
}
