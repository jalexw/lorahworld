"use client";

import { Button, Checkbox, Collapsible, CollapsibleContent, CollapsibleTrigger, Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage, Input, PasswordInput, useForm, useToast } from "@schemavaults/ui";
import { useEffect, useEffectEvent, useRef, type ReactElement } from "react";
import { zodResolver } from "@hookform/resolvers/zod"
import { Dices, Play } from "lucide-react";
import { useRouter } from "next/navigation";
import { type GameServerConnectionSettingsFormData, gameServerConnectionSettingsFormSchema } from "@/lib/GameServerConnectionSettings";
import {
  lookupRememberedGameServerPassword,
  normalizeGameServerUrlKey,
  resolveGameServerPasswordAutofill,
  type GameServerPasswordAutofill,
  type RememberedGameServerPasswords,
} from "@/lib/RememberedGameServerPasswords";
import useGameServerConnectionSettingsStore from "@/hooks/useGameServerConnectionSettingsStore";
import useRememberedGameServerPasswordsStore from "@/hooks/useRememberedGameServerPasswordsStore";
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
  const rememberedPasswords: RememberedGameServerPasswords =
    useRememberedGameServerPasswordsStore((store) => store.passwords);
  const rememberPassword = useRememberedGameServerPasswordsStore(
    (store) => store.rememberPassword,
  );
  const forgetPassword = useRememberedGameServerPasswordsStore(
    (store) => store.forgetPassword,
  );
  const authContext = useAuth();

  const form = useForm<GameServerConnectionSettingsFormData>({
    resolver: zodResolver(gameServerConnectionSettingsFormSchema),
    defaultValues: {
      game_server_url: default_game_server_url,
      game_server_password: "",
      uid: allow_insecure_dev_uid ? "" : (
        (authContext.ready ? authContext.client.current?.currentUser?.uid : undefined) ?? ""
      ),
      debug: false,
      // Filled in after mount from the remembered "URL => password" map: the
      // store rehydrates from localStorage, which does not exist during SSR,
      // so seeding it here would render one thing on the server and another
      // on the client.
      remember_password: false
    },
  });

  const game_server_url: string = form.watch("game_server_url");

  // What this form last auto-filled into the password field, so a later URL
  // change can tell its own fill apart from a password the player typed.
  const autofilledPasswordRef = useRef<string | undefined>(undefined);
  // The (url key, remembered password) pair the last autofill ran for. It
  // guards against re-filling on unrelated re-renders — in particular against
  // re-checking "Remember password?" right after the player unchecks it —
  // while still letting the fill run when the map itself changes (which is how
  // the store's asynchronous rehydration reaches an already-mounted form).
  const lastAutofillRef = useRef<
    { key: string; remembered: string | undefined } | undefined
  >(undefined);

  const autofillRememberedPassword = useEffectEvent(
    (url: string, passwords: RememberedGameServerPasswords): void => {
      const key: string | undefined = normalizeGameServerUrlKey(url);
      if (key === undefined) {
        // Half-typed URL: wait for it to become a server we could look up.
        return;
      }
      const remembered: string | undefined =
        lookupRememberedGameServerPassword(passwords, url);
      const last = lastAutofillRef.current;
      if (last && last.key === key && last.remembered === remembered) {
        return;
      }
      lastAutofillRef.current = { key, remembered };

      const autofill: GameServerPasswordAutofill | undefined =
        resolveGameServerPasswordAutofill({
          remembered_password: remembered,
          current_password: form.getValues("game_server_password") ?? "",
          autofilled_password: autofilledPasswordRef.current,
        });
      if (!autofill) {
        return;
      }
      autofilledPasswordRef.current = autofill.password;
      form.setValue("game_server_password", autofill.password);
      form.setValue("remember_password", autofill.remember);
    },
  );

  // Auto-fill the password whenever the form points at a server we have one
  // remembered for (and on rehydration, when the map arrives after mount).
  useEffect(() => {
    autofillRememberedPassword(game_server_url, rememberedPasswords);
  }, [game_server_url, rememberedPasswords]);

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

    // Populate (or clear) this server's entry in the remembered
    // "URL => password" map from what the form was submitted with.
    if (settingsSubmitValues.remember_password) {
      rememberPassword(
        settingsSubmitValues.game_server_url,
        settingsSubmitValues.game_server_password,
      );
    } else {
      forgetPassword(settingsSubmitValues.game_server_url);
    }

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
        <h2 className="text-center font-display text-lg font-semibold">Connection options</h2>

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

        <FormField
          control={form.control}
          name="remember_password"
          render={({ field }) => (
            <FormItem className="flex flex-row items-start gap-3 space-y-0 mt-4">
              <FormControl>
                <Checkbox
                  checked={field.value}
                  onCheckedChange={(checked): void => field.onChange(checked === true)}
                />
              </FormControl>
              <div className="space-y-1 leading-none">
                <FormLabel>Remember password?</FormLabel>
                <FormDescription>
                  Save this password for this server in your browser, and fill it in automatically next time.
                </FormDescription>
              </div>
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
