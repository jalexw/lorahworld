"use client";

import { Button, Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage, Input, useForm, useToast } from "@schemavaults/ui";
import type { ReactElement } from "react";
import { zodResolver } from "@hookform/resolvers/zod"
import { Dices, Play } from "lucide-react";
import { useRouter } from "next/navigation";
import { type GameServerConnectionSettingsFormData, gameServerConnectionSettingsFormSchema } from "@/lib/GameServerConnectionSettings";
import useGameServerConnectionSettingsStore from "@/hooks/useGameServerConnectionSettingsStore";

export interface GameServerConnectionFormProps {
  default_game_server_url: string;
  allow_insecure_dev_uid: boolean;
  play_game_route: string;
}

function GameServerConnectionForm({ play_game_route, default_game_server_url, allow_insecure_dev_uid }: GameServerConnectionFormProps): ReactElement {
  const router = useRouter();
  const { toast } = useToast();
  const { saveSettings } = useGameServerConnectionSettingsStore();

  const form = useForm<GameServerConnectionSettingsFormData>({
    resolver: zodResolver(gameServerConnectionSettingsFormSchema),
    defaultValues: {
      game_server_url: default_game_server_url,
      game_server_password: "",
      dev_uid: "",
      dev_username: ""
    },
  });

  function onSubmit(values: GameServerConnectionSettingsFormData): void {
    toast({
      title: `Connecting to game server...`,
      description: `URL: '${values.game_server_url}'`
    });
    // Normalize the dev-only identity fields: empty string means unset, and a
    // username only makes sense alongside a dev uid.
    const dev_uid: string | undefined = values.dev_uid ? values.dev_uid : undefined;
    saveSettings({
      ...values,
      dev_uid,
      dev_username: dev_uid ? (values.dev_username || "DevPlayer") : undefined,
    });
    router.push(play_game_route)
    return;
  }

  function onSubmitFailure(e: unknown): void {
    console.error(e);
    toast({
      variant: "destructive",
      title: "Failed to submit connection form!",
      description: "See console for more details!"
    })
    return;
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit, onSubmitFailure)}
        className="w-full md:max-w-[28rem] lg:max-w-[32rem] p-2 sm:p-4 md:p-6 lg:p-8"
      >
        <h2 className="text-center">Connection options:</h2>

        <FormField
          control={form.control}
          name="game_server_url"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Game Server URL</FormLabel>
              <FormControl>
                <Input {...field} suppressHydrationWarning />
              </FormControl>
              <FormDescription>
                Specify the URL of the server you would like to join!
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="game_server_password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Game Server Password</FormLabel>
              <FormControl>
                <Input {...field} suppressHydrationWarning />
              </FormControl>
              <FormDescription>
                (Optional) Specify the password of the game server you would like to join, if required!
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        {allow_insecure_dev_uid && (
          <fieldset className="mt-6 rounded-md border border-destructive p-4">
            <legend className="px-2 text-sm font-semibold text-destructive">
              Insecure dev identity (no authentication)
            </legend>

            <FormField
              control={form.control}
              name="dev_uid"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Player UID</FormLabel>
                  <div className="flex flex-row flex-nowrap gap-2">
                    <FormControl>
                      <Input {...field} suppressHydrationWarning />
                    </FormControl>
                    <Button
                      type="button"
                      variant="outline"
                      className="flex flex-row flex-nowrap gap-2 shrink-0"
                      onClick={(): void => {
                        form.setValue("dev_uid", crypto.randomUUID(), {
                          shouldValidate: true,
                          shouldDirty: true,
                        });
                      }}
                    >
                      <Dices className="h-4 w-4" />
                      Generate
                    </Button>
                  </div>
                  <FormDescription>
                    DEV ONLY: connect as this UUID without authentication. The
                    game server must be running with
                    DANGEROUSLY_ALLOW_INSECURE_UID_AUTH=true. Leave empty to use
                    normal authentication.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="dev_username"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Username</FormLabel>
                  <FormControl>
                    <Input {...field} suppressHydrationWarning />
                  </FormControl>
                  <FormDescription>
                    Display name shown to other players (defaults to
                    &quot;DevPlayer&quot;).
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </fieldset>
        )}

        <div className="w-full flex items-center justify-center mt-10">
          <Button className="flex flex-row flex-nowrap gap-4" type='submit'>
            <Play className="h-6 w-6" />
            Connect
          </Button>
        </div>
      </form>
    </Form>
  );
}

export default GameServerConnectionForm;
