"use client";

// One labelled select in the create world dialog, with the chosen option's
// description under it (so the admin reads what a generator, template or
// setting does as they pick it). Options may be grouped — the
// generators split into world generators and test world fixtures.

import type { ReactElement } from "react";
import {
  Label,
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@schemavaults/ui";

export interface IWorldSettingOption<T extends string> {
  value: T;
  label: string;
  description: string;
  /** Shown beside the label in a muted monospace (e.g. a generator id). */
  detail?: string;
}

export interface IWorldSettingOptionGroup<T extends string> {
  /** Heading over the group; ungrouped options leave it out. */
  label?: string;
  options: readonly IWorldSettingOption<T>[];
}

export interface IWorldSettingSelectProps<T extends string> {
  id: string;
  label: string;
  value: T;
  groups: readonly IWorldSettingOptionGroup<T>[];
  onChange: (value: T) => void;
  disabled?: boolean;
}

function WorldSettingSelectItem<T extends string>({
  option,
}: {
  option: IWorldSettingOption<T>;
}): ReactElement {
  return (
    <SelectItem value={option.value} className="hover:cursor-pointer">
      {option.label}
      {option.detail && (
        <span className="ml-2 font-mono text-xs text-muted-foreground">
          {option.detail}
        </span>
      )}
    </SelectItem>
  );
}

export default function WorldSettingSelect<T extends string>({
  id,
  label,
  value,
  groups,
  onChange,
  disabled,
}: IWorldSettingSelectProps<T>): ReactElement {
  const options: IWorldSettingOption<T>[] = groups.flatMap(
    (group): IWorldSettingOption<T>[] => [...group.options],
  );
  const selected: IWorldSettingOption<T> | undefined = options.find(
    (option) => option.value === value,
  );

  return (
    <div className="flex flex-col gap-1.5 min-w-0">
      <Label htmlFor={id}>{label}</Label>
      <Select
        value={value}
        disabled={disabled}
        onValueChange={(next: string): void => {
          // Only ever hand back one of the offered (typed) values.
          const option = options.find((candidate) => candidate.value === next);
          if (option) {
            onChange(option.value);
          }
        }}
      >
        <SelectTrigger id={id} className="w-full hover:cursor-pointer">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {groups.map((group, index): ReactElement => (
            <SelectGroup key={group.label ?? `group-${index}`}>
              {group.label && <SelectLabel>{group.label}</SelectLabel>}
              {group.options.map((option) => (
                <WorldSettingSelectItem key={option.value} option={option} />
              ))}
            </SelectGroup>
          ))}
        </SelectContent>
      </Select>
      {selected && (
        // Generator descriptions run long: clamp them, full text on hover.
        <p
          className="text-xs text-muted-foreground line-clamp-3"
          title={selected.description}
        >
          {selected.description}
        </p>
      )}
    </div>
  );
}
