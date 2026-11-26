// create-world-form-validation.ts
//
// Turning the create world dialog's form into a `createWorld` request,
// checked against the same schema the server validates with. The server
// stays the authority (it re-checks the generator and that the id is free);
// this only catches mistakes early, next to the field that has them.

import { z } from "zod";
import {
  createCreateWorldRequestSchema,
  type CreateWorldRequest,
} from "@lorahworld/common/SocketEvents/CreateWorldRequest";
import type {
  ICreateWorldExistingWorlds,
  ICreateWorldFormState,
} from "./create-world-form";

const createWorldRequestSchema = createCreateWorldRequestSchema(z);

export type TCreateWorldFormField = keyof CreateWorldRequest;

export type TCreateWorldFormErrors = Partial<
  Record<TCreateWorldFormField, string>
>;

export type TCreateWorldFormValidation =
  | { ok: true; request: CreateWorldRequest; errors: TCreateWorldFormErrors }
  | { ok: false; errors: TCreateWorldFormErrors };

/** A typed friction coefficient, or null when it is not a number at all. */
export function parseFrictionInput(raw: string): number | null {
  const trimmed = raw.trim();
  const value = Number(trimmed);
  return trimmed === "" || Number.isNaN(value) ? null : value;
}

export function validateCreateWorldForm(
  form: ICreateWorldFormState,
  existing: ICreateWorldExistingWorlds,
): TCreateWorldFormValidation {
  const errors: TCreateWorldFormErrors = {};
  const id = form.id.trim();
  // A blank name falls back to the id.
  const name = form.name.trim() || id;
  const ground_friction = parseFrictionInput(form.ground_friction);
  const air_friction = parseFrictionInput(form.air_friction);
  if (ground_friction === null) {
    errors.ground_friction = "Enter a number (0 is frictionless).";
  }
  if (air_friction === null) {
    errors.air_friction = "Enter a number (0 is frictionless).";
  }
  const parsed = createWorldRequestSchema.safeParse({
    id,
    name,
    terrain_generator: form.terrain_generator,
    atmosphere: form.atmosphere,
    mob_spawning: form.mob_spawning,
    mob_despawning: form.mob_despawning,
    inventory_on_death: form.inventory_on_death,
    dungeon_portals: form.dungeon_portals,
    building: form.building,
    pvp: form.pvp,
    ground_friction: ground_friction ?? Number.NaN,
    air_friction: air_friction ?? Number.NaN,
  });
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const field = issue.path[0] as TCreateWorldFormField | undefined;
      // A blank name only fails because the id it fell back to did.
      if (field && !(field === "name" && form.name.trim() === "")) {
        errors[field] ??= issue.message;
      }
    }
  }
  if (existing.ids.includes(id)) {
    errors.id ??= "A world with this ID already exists.";
  }
  // Names are unique too — including one a blank name takes from the id.
  if (name !== "" && existing.names.includes(name)) {
    errors.name ??= `A world named '${name}' already exists.`;
  }
  return parsed.success && Object.keys(errors).length === 0
    ? { ok: true, request: parsed.data, errors }
    : { ok: false, errors };
}

/**
 * The errors worth showing: every one once the admin has tried to submit,
 * before that only those on fields they have typed into (so a blank form is
 * not a wall of red).
 */
export function visibleCreateWorldFormErrors(
  errors: TCreateWorldFormErrors,
  form: ICreateWorldFormState,
  submitted: boolean,
): TCreateWorldFormErrors {
  if (submitted) {
    return errors;
  }
  const typed: Partial<Record<TCreateWorldFormField, string>> = {
    id: form.id,
    name: form.name,
    ground_friction: form.ground_friction,
    air_friction: form.air_friction,
  };
  return Object.fromEntries(
    Object.entries(errors).filter(
      ([field]) => (typed[field as TCreateWorldFormField] ?? "").trim() !== "",
    ),
  );
}
