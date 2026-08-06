"use client";

import { Button, Checkbox, Collapsible, CollapsibleContent, CollapsibleTrigger, Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage, Input, PasswordInput, useForm, useToast } from "@schemavaults/ui";
import { useEffect, useEffectEvent, type ReactElement } from "react";
import { zodResolver } from "@hookform/resolvers/zod"
import { Dices, Play } from "lucide-react";
import { useRouter } from "next/navigation";
import { type GameServerConnectionSettingsFormData, gameServerConnectionSettingsFormSchema } from "@/lib/GameServerConnectionSettings";
import useGameServerConnectionSettingsStore from "@/hooks/useGameServerConnectionSettingsStore";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import { useAuth, UserData } from "@schemavaults/auth-react-provider";
import GameServerStatusIndicator from "./GameServerStatusIndicator";

export interface GameServerConnectionFormProps {
  default_game_server_url: string;
  allow_insecure_dev_uid: boolean;
  connect_submit_route: string;
}

const devUidFieldDescription: string = "DEV ONLY: connect as this UUID without authentication. The game server must be running with DANGEROUSLY_ALLOW_INSECURE_UID_AUTH=true. Leave empty to use normal authentication."
const prodUidFieldDescription: string = "The user ID associated with the account you are logged in as. This should be prepopulated."

function GameServerConnectionForm(
  {
    connect_submit_route,
    default_game_server_url,
    allow_insecure_dev_uid
  }: GameServerConnectionFormProps
): ReactElement {
  const router = useRouter();
  const { toast } = useToast();
  const { saveSettings } = useGameServerConnectionSettingsStore();
  const authContext = useAuth();

  const form = useForm<GameServerConnectionSettingsFormData>({
    resolver: zodResolver(gameServerConnectionSettingsFormSchema),
    defaultValues: {
      game_server_url: default_game_server_url,
      game_server_password: "",
      uid: allow_insecure_dev_uid ? "" : (
        (authContext.ready ? authContext.client.current?.currentUser?.uid : undefined) ?? ""
      ),
      debug: false
    },
  });

  const updateUidFieldFromProdAuthCurrentUser = useEffectEvent((user: UserData | null): void => {
    if (user) {
      const uid = user.uid;
      const currentFormUid: string = form.getValues('uid');
      if (currentFormUid !== uid) {
        form.setValue('uid', uid);
      }
      return;
    } else {
      // They should be logged in on this page
      router.push("/")
      return;
    }
  })

  // Effect to load the current user ID into connection settings
  useEffect(() => {
    if (allow_insecure_dev_uid) {
      // dont run this effect in insecure dev mode
      return;
    }
    // This client is using the real production auth system. Don't judge the
    // session until the auth client has initialized: its user is always null
    // before then, and treating that as "logged out" would bounce a valid
    // session to the homepage on every hard load of /connect (deep link,
    // refresh, or a mobile browser restoring an evicted tab).
    if (!authContext.ready) {
      return;
    }
    const authClient = authContext.client.current;
    if (!authClient) {
      return;
    }
    updateUidFieldFromProdAuthCurrentUser(authClient.currentUser);
    // Re-judge on auth state changes so a logout while parked on /connect
    // still redirects away.
    const listener_id: string = authClient.onAuthStateChanged((): void => {
      updateUidFieldFromProdAuthCurrentUser(authClient.currentUser);
    });
    return (): void => {
      try {
        authClient.removeAuthStateChangeListener(listener_id);
      } catch (e) {
        console.error(
          "[GameServerConnectionForm] Failed to remove auth state change listener: ",
          e,
        );
      }
    };
  }, [allow_insecure_dev_uid, authContext]);

  function onSubmit(settingsSubmitValues: GameServerConnectionSettingsFormData): void {
    toast({
      title: `Connecting to game server...`,
      description: `URL: '${settingsSubmitValues.game_server_url}'`
    });

    saveSettings(settingsSubmitValues);
    console.log(
      `[GameServerConnectionForm] Navigating to connection route '${connect_submit_route}' with settings:`,
      settingsSubmitValues
    )
    router.push(connect_submit_route)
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

        {/* Live server health: online / updating / app down / machine unreachable */}
        <GameServerStatusIndicator
          game_server_url={form.watch("game_server_url")}
        />

        <FormField
          control={form.control}
          name="game_server_password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Game Server Password</FormLabel>
              <FormControl>
                <PasswordInput
                  {...field}
                  autoComplete="off"
                  suppressHydrationWarning
                />
              </FormControl>
              <FormDescription>
                (Optional) Specify the password of the game server you would like to join, if required!
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <Collapsible
          variant="outline"
          className="mt-4"
          defaultOpen={allow_insecure_dev_uid}
        >
          <CollapsibleTrigger>Advanced Settings</CollapsibleTrigger>
          {/* forceMount keeps the fields registered with react-hook-form while collapsed */}
          <CollapsibleContent forceMount>
            <FormField
              control={form.control}
              name="uid"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Player UID</FormLabel>
                  <div className="flex flex-row flex-nowrap gap-2">
                    <FormControl>
                      <Input
                        {...field}
                        suppressHydrationWarning
                        disabled={field.disabled || !allow_insecure_dev_uid}
                      />
                    </FormControl>
                    {
                      // Show randomize button (but only when UID is not determined by auth client)
                      allow_insecure_dev_uid && (
                        <Button
                          type="button"
                          variant="outline"
                          className="flex flex-row flex-nowrap gap-2 shrink-0"
                          onClick={(): void => {
                            form.setValue("uid", crypto.randomUUID(), {
                              shouldValidate: true,
                              shouldDirty: true,
                            });
                          }}
                        >
                          <Dices className="h-4 w-4" />
                          Randomize
                        </Button>
                      )
                    }

                  </div>
                  <FormDescription>
                    { allow_insecure_dev_uid ? devUidFieldDescription : prodUidFieldDescription }
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="debug"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start gap-3 space-y-0 mt-4">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={(checked): void => field.onChange(checked === true)}
                    />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel>Debug Mode</FormLabel>
                    <FormDescription>
                      Log verbose connection/game details to the console and render world grid lines.
                    </FormDescription>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CollapsibleContent>
        </Collapsible>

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
