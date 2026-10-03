"use client";

// The admin worlds page's "Create world" button and dialog: pick a template
// (a standard world on the server's defaults, or a copy of a test world),
// adjust the id, name, terrain generator and settings, and send the
// `createWorld` admin command. The server's answer — the stored world or its
// refusal — is what the toast reports; the form's own checks only catch
// mistakes before the round trip.

import {
  useCallback,
  useMemo,
  useState,
  type FormEvent,
  type ReactElement,
} from "react";
import { Plus } from "lucide-react";
import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  useToast,
} from "@schemavaults/ui";
import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import type { CreateWorldResponse } from "@lorahworld/common/SocketEvents";
import type { WorldDefinition } from "@lorahworld/common/WorldDefinition";
import useGameServerConnectionRef from "@/hooks/useGameServerConnectionRef";
import type { ICreateWorldOptions } from "./create-world-options";
import {
  applyCreateWorldTemplate,
  listCreateWorldTemplates,
  type ICreateWorldExistingWorlds,
  type ICreateWorldFormState,
  type ICreateWorldTemplate,
} from "./create-world-form";
import {
  validateCreateWorldForm,
  visibleCreateWorldFormErrors,
} from "./create-world-form-validation";
import CreateWorldFormFields from "./CreateWorldFormFields";

/** How long the dialog waits for the server's createWorld acknowledgement. */
export const CREATE_WORLD_TIMEOUT_MS = 5_000 as const satisfies number;

export interface ICreateWorldDialogProps {
  options: ICreateWorldOptions;
  config: LorahworldServerConfig;
  /** The stored worlds' ids and names (from the listing), to flag clashes early. */
  existingWorlds: ICreateWorldExistingWorlds;
  onCreated: (world: WorldDefinition) => void;
}

export default function CreateWorldDialog({
  options,
  config,
  existingWorlds,
  onCreated,
}: ICreateWorldDialogProps): ReactElement {
  const connectionRef = useGameServerConnectionRef();
  const { toast } = useToast();
  const templates: ICreateWorldTemplate[] = useMemo(
    (): ICreateWorldTemplate[] =>
      listCreateWorldTemplates(config, options.test_worlds),
    [config, options.test_worlds],
  );
  const [open, setOpen] = useState<boolean>(false);
  const [form, setForm] = useState<ICreateWorldFormState>(
    (): ICreateWorldFormState =>
      applyCreateWorldTemplate(null, templates[0]!, existingWorlds),
  );
  const [submitted, setSubmitted] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const validation = useMemo(
    () => validateCreateWorldForm(form, existingWorlds),
    [form, existingWorlds],
  );

  const onOpenChange = useCallback(
    (next: boolean): void => {
      if (submitting) {
        return;
      }
      if (next) {
        // Every visit starts from a clean standard world.
        setForm(applyCreateWorldTemplate(null, templates[0]!, existingWorlds));
        setSubmitted(false);
      }
      setOpen(next);
    },
    [submitting, templates, existingWorlds],
  );

  const onTemplateChange = useCallback(
    (template_id: string): void => {
      const template = templates.find((candidate) => candidate.id === template_id);
      if (template) {
        setForm((current) =>
          applyCreateWorldTemplate(current, template, existingWorlds),
        );
      }
    },
    [templates, existingWorlds],
  );

  const onSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    setSubmitted(true);
    if (!validation.ok) {
      return;
    }
    const connection = connectionRef.current;
    if (!connection) {
      toast({ title: "Game server connection not ready!", variant: "destructive" });
      return;
    }
    const { request } = validation;
    setSubmitting(true);
    connection
      .createWorld(request, CREATE_WORLD_TIMEOUT_MS)
      .then((response: CreateWorldResponse): void => {
        if (!response.ok) {
          toast({
            title: `Failed to create world '${request.id}'`,
            description: response.reason,
            variant: "destructive",
          });
          return;
        }
        toast({
          title: `Created world '${response.world.name}'`,
          description: `Players can travel there with /world ${response.world.id} or through a portal; it loads on the first visit.`,
        });
        setOpen(false);
        onCreated(response.world);
      })
      .catch((e: unknown): void => {
        toast({
          title: `Failed to create world '${request.id}'`,
          description: e instanceof Error ? e.message : String(e),
          variant: "destructive",
        });
      })
      .finally((): void => {
        setSubmitting(false);
      });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button className="hover:cursor-pointer flex flex-row gap-2 flex-nowrap">
          <Plus className="h-4 w-4" /> Create world
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[640px] max-h-[90vh] overflow-y-auto">
        <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
          <DialogHeader>
            <DialogTitle className="font-display tracking-wide">Create world</DialogTitle>
            <DialogDescription>
              Start from a standard world or a copy of a test world, then adjust
              its generator and settings. The world loads the first time a
              player travels there.
            </DialogDescription>
          </DialogHeader>
          <CreateWorldFormFields
            form={form}
            templates={templates}
            generators={options.generators}
            errors={visibleCreateWorldFormErrors(validation.errors, form, submitted)}
            disabled={submitting}
            onTemplateChange={onTemplateChange}
            onChange={(patch): void => {
              setForm((current) => ({ ...current, ...patch }));
            }}
          />
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={submitting}>
                Cancel
              </Button>
            </DialogClose>
            <Button
              type="submit"
              disabled={submitting || (submitted && !validation.ok)}
              className="hover:cursor-pointer"
            >
              {submitting ? "Creating…" : "Create world"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
