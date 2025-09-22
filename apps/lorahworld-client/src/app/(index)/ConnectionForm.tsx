"use client";

import { Button, Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage, Input, useForm, useToast } from "@schemavaults/ui";
import type { ReactElement } from "react";
import { zodResolver } from "@hookform/resolvers/zod"
import getDefaultServerAddress from "@/lib/DefaultGameServerAddress";
import { Play } from "lucide-react";
import { useRouter } from "next/navigation";
import { type ConnectionSettingsFormData, connectionSettingsFormSchema } from "@/lib/ConnectionSettings";

export interface ConnectionFormProps {
  default_game_server_url: string;
}

function ConnectionForm({}): ReactElement {
  const router = useRouter();
  const { toast } = useToast();

  const form = useForm<ConnectionSettingsFormData>({
    resolver: zodResolver(connectionSettingsFormSchema),
    defaultValues: {
      game_server_url: getDefaultServerAddress(),
      username: ""
    },
  });

  function buildClientGameUrl(settings: ConnectionSettingsFormData): `/game?${string}` {
    const { game_server_url, username } = settings;

    return `/game?${new URLSearchParams({
      game_server_url,
      username
    }).toString()}`
  }

  function onSubmit(values: ConnectionSettingsFormData): void {
    const game_server_url = values.game_server_url;
    router.push(buildClientGameUrl(values))
    toast({
      title: `Connecting to game server as '${values.username}'`,
      description: `Server Address: '${game_server_url}'`
    })
  }

  function onSubmitFailure(e: unknown): void {
    console.error(e);
    toast({
      variant: "destructive",
      title: "Failed to submit connection form!",
      description: "See console for more details!"
    })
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
          name="username"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Username</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormDescription>
                How should you appear to other players?
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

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

export default ConnectionForm;
