"use client";

import { Button, Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage, Input, useForm, useToast } from "@schemavaults/ui";
import type { ReactElement } from "react";
import { zodResolver } from "@hookform/resolvers/zod"
import { Play } from "lucide-react";
import { useRouter } from "next/navigation";
import { type ConnectionSettingsFormData, gameServerConnectionSettingsFormSchema } from "@/lib/GameServerConnectionSettings";

export interface GameServerConnectionFormProps {
  default_game_server_url: string;
}

function GameServerConnectionForm({ default_game_server_url }: GameServerConnectionFormProps): ReactElement {
  const router = useRouter();
  const { toast } = useToast();

  const form = useForm<ConnectionSettingsFormData>({
    resolver: zodResolver(gameServerConnectionSettingsFormSchema),
    defaultValues: {
      game_server_url: default_game_server_url,
      game_server_password: ""
    },
  });

  function buildClientGameUrl(settings: ConnectionSettingsFormData): `/game?${string}` {
    const { game_server_url, game_server_password } = settings;

    const searchParams = new URLSearchParams({
      game_server_url
    });

    if (typeof game_server_password === 'string' && game_server_password.length > 0) {
      searchParams.set('game_server_password', game_server_password);
    }

    return `/game?${searchParams.toString()}`
  }

  function onSubmit(values: ConnectionSettingsFormData): void {
    const game_server_url = values.game_server_url;
    toast({
      title: `Connecting to game server...`,
      description: `URL: '${game_server_url}'`
    });
    router.push(buildClientGameUrl(values))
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
