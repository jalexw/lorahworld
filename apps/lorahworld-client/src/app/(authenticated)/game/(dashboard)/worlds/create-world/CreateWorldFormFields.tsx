"use client";

// The create world dialog's fields: the template to start from, the id and
// name, the terrain generator, and the world's settings. Every option list is
// walked off a registry or label table (generators and test worlds arrive
// pre-built from the page's server component), so a new generator, test
// world, atmosphere or setting shows up here without touching this file.

import type { InputHTMLAttributes, ReactElement } from "react";
import { cn, Input, Label } from "@schemavaults/ui";
import {
  MAX_WORLD_ID_LENGTH,
  MAX_WORLD_NAME_LENGTH,
} from "@lorahworld/common/WorldDefinition";
import { MAX_MOVEMENT_FRICTION } from "@lorahworld/common/physics";
import type { ICreateWorldGeneratorOption } from "./create-world-options";
import type {
  ICreateWorldFormState,
  ICreateWorldTemplate,
} from "./create-world-form";
import type { TCreateWorldFormErrors } from "./create-world-form-validation";
import {
  ATMOSPHERE_OPTIONS,
  generatorGroups,
  INVENTORY_ON_DEATH_OPTIONS,
  DUNGEON_PORTALS_OPTIONS,
  BUILDING_OPTIONS,
  PVP_OPTIONS,
  MOB_DESPAWNING_OPTIONS,
  MOB_SPAWNING_OPTIONS,
  templateGroups,
} from "./create-world-select-options";
import WorldSettingSelect from "./WorldSettingSelect";

function FormTextField({
  id,
  label,
  hint,
  error,
  className,
  ...inputProps
}: InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  hint: string;
  error: string | undefined;
}): ReactElement {
  return (
    <div className="flex flex-col gap-1.5 min-w-0">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={`${id}-hint`}
        className={className}
        {...inputProps}
      />
      <p
        id={`${id}-hint`}
        className={cn(
          "text-xs",
          error ? "text-destructive" : "text-muted-foreground",
        )}
      >
        {error ?? hint}
      </p>
    </div>
  );
}

export interface ICreateWorldFormFieldsProps {
  form: ICreateWorldFormState;
  templates: readonly ICreateWorldTemplate[];
  generators: readonly ICreateWorldGeneratorOption[];
  errors: TCreateWorldFormErrors;
  disabled: boolean;
  onTemplateChange: (template_id: string) => void;
  onChange: (patch: Partial<ICreateWorldFormState>) => void;
}

export default function CreateWorldFormFields({
  form,
  templates,
  generators,
  errors,
  disabled,
  onTemplateChange,
  onChange,
}: ICreateWorldFormFieldsProps): ReactElement {
  const frictionHint = `Per second, 0 (frictionless) to ${MAX_MOVEMENT_FRICTION}.`;
  return (
    <div className="flex flex-col gap-4">
      <WorldSettingSelect
        id="create-world-template"
        label="Start from"
        value={form.template_id}
        groups={templateGroups(templates)}
        onChange={onTemplateChange}
        disabled={disabled}
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormTextField
          id="create-world-id"
          label="World ID"
          hint="Letters, digits, - and _. Seeds the terrain."
          error={errors.id}
          className="font-mono"
          value={form.id}
          maxLength={MAX_WORLD_ID_LENGTH}
          autoComplete="off"
          spellCheck={false}
          disabled={disabled}
          onChange={(e) => onChange({ id: e.target.value })}
        />
        <FormTextField
          id="create-world-name"
          label="Name"
          hint="Optional — defaults to the world ID."
          error={errors.name}
          value={form.name}
          placeholder={form.id.trim() || undefined}
          maxLength={MAX_WORLD_NAME_LENGTH}
          autoComplete="off"
          disabled={disabled}
          onChange={(e) => onChange({ name: e.target.value })}
        />
      </div>
      <WorldSettingSelect
        id="create-world-generator"
        label="Terrain generator"
        value={form.terrain_generator}
        groups={generatorGroups(generators)}
        onChange={(terrain_generator) => onChange({ terrain_generator })}
        disabled={disabled}
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <WorldSettingSelect
          id="create-world-atmosphere"
          label="Atmosphere"
          value={form.atmosphere}
          groups={ATMOSPHERE_OPTIONS}
          onChange={(atmosphere) => onChange({ atmosphere })}
          disabled={disabled}
        />
        <WorldSettingSelect
          id="create-world-mob-spawning"
          label="Mobs"
          value={form.mob_spawning}
          groups={MOB_SPAWNING_OPTIONS}
          onChange={(mob_spawning) => onChange({ mob_spawning })}
          disabled={disabled}
        />
        <WorldSettingSelect
          id="create-world-mob-despawning"
          label="Mob despawning"
          value={form.mob_despawning}
          groups={MOB_DESPAWNING_OPTIONS}
          onChange={(mob_despawning) => onChange({ mob_despawning })}
          disabled={disabled}
        />
        <WorldSettingSelect
          id="create-world-inventory-on-death"
          label="On death"
          value={form.inventory_on_death}
          groups={INVENTORY_ON_DEATH_OPTIONS}
          onChange={(inventory_on_death) => onChange({ inventory_on_death })}
          disabled={disabled}
        />
        <WorldSettingSelect
          id="create-world-dungeon-portals"
          label="Dungeon rifts"
          value={form.dungeon_portals}
          groups={DUNGEON_PORTALS_OPTIONS}
          onChange={(dungeon_portals) => onChange({ dungeon_portals })}
          disabled={disabled}
        />
        <WorldSettingSelect
          id="create-world-building"
          label="Building"
          value={form.building}
          groups={BUILDING_OPTIONS}
          onChange={(building) => onChange({ building })}
          disabled={disabled}
        />
        <WorldSettingSelect
          id="create-world-pvp"
          label="PvP"
          value={form.pvp}
          groups={PVP_OPTIONS}
          onChange={(pvp) => onChange({ pvp })}
          disabled={disabled}
        />
        <FormTextField
          id="create-world-ground-friction"
          label="Ground friction"
          hint={frictionHint}
          error={errors.ground_friction}
          type="number"
          inputMode="decimal"
          step="any"
          min={0}
          max={MAX_MOVEMENT_FRICTION}
          value={form.ground_friction}
          disabled={disabled}
          onChange={(e) => onChange({ ground_friction: e.target.value })}
        />
        <FormTextField
          id="create-world-air-friction"
          label="Air friction"
          hint={frictionHint}
          error={errors.air_friction}
          type="number"
          inputMode="decimal"
          step="any"
          min={0}
          max={MAX_MOVEMENT_FRICTION}
          value={form.air_friction}
          disabled={disabled}
          onChange={(e) => onChange({ air_friction: e.target.value })}
        />
      </div>
    </div>
  );
}
