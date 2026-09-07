"use client";

import type { ReactElement } from "react";
import Link from "next/link";
import { FloatingActionButton } from "@schemavaults/ui";
import {
  useAuth,
  useCurrentUser,
  useRedirectUrlConfiguration,
  type UserData,
} from "@schemavaults/auth-react-provider";
import { Play } from "lucide-react";
import useInsecureDevUidAuthIsAllowed from "@/hooks/useInsecureDevUidAuthIsAllowed";
import { resolvePlayNowHref } from "./play-now-href";

/**
 * The wiki's floating "Play now" button. It links a signed-in reader to the
 * game connection form and a signed-out one to the login page; with insecure
 * dev uid auth enabled there is no auth server, so it always goes straight to
 * the connect form.
 *
 * The signed-in user is read from the auth client's local cache, which only
 * exists in the browser: the server always renders the login link and the
 * first client render may already know better. The label never changes, so
 * the only thing that can differ is the anchor's href — hence the
 * `suppressHydrationWarning` on the link rather than a delayed render.
 *
 * The FAB is rendered statically inside the link (this version of the
 * component cannot `asChild` around a Link), so the fixed positioning lives
 * on the link itself.
 */
export default function DocsPlayNowFab(): ReactElement {
  const auth = useAuth();
  const currentUser: UserData | null = useCurrentUser();
  const redirectUrls = useRedirectUrlConfiguration();
  const allow_insecure_dev_uid: boolean = useInsecureDevUidAuthIsAllowed();

  const href: string = resolvePlayNowHref({
    allow_insecure_dev_uid,
    authenticated: auth.ready && currentUser !== null,
    connect_uri: redirectUrls.authed_on_unauthed_redirect_uri,
    login_uri: redirectUrls.login_uri,
  });

  return (
    <Link
      href={href}
      suppressHydrationWarning
      className="fixed bottom-6 right-6 z-40 inline-flex rounded-full focus-visible:outline-none"
      aria-label="Play now"
    >
      <FloatingActionButton
        position="static"
        icon={<Play aria-hidden />}
        label="Play now"
        tabIndex={-1}
        className="hover:cursor-pointer"
      />
    </Link>
  );
}
