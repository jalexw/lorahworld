// tutorial-kit.ts
//
// The gear the armoury hands a new character to try in the training yard:
// one of each kind of weapon — a sword, a hunting bow with a quiver of
// arrows, a fire staff — and a few berries to eat. It is the tutorial's
// own: like everything else carried in the tutorial, it stays behind when
// the character steps through the rift into the world.

import type { ITutorialGrantedItem } from "./steps/TutorialStep";

export const TUTORIAL_KIT: readonly ITutorialGrantedItem[] = [
  { item_type_id: "iron_sword", quantity: 1 },
  { item_type_id: "hunting_bow", quantity: 1 },
  { item_type_id: "arrow", quantity: 16 },
  { item_type_id: "fire_staff", quantity: 1 },
  { item_type_id: "berries", quantity: 6 },
];
