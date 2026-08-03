"use client";

import type { PropsWithChildren, ReactElement, ReactNode } from "react";
import { SignOutButton } from "@schemavaults/auth-ui";
import { useCurrentUser, type UserData } from "@schemavaults/auth-react-provider";
import Link from "next/link";

function NextLink({ href, children }: PropsWithChildren<{ href: string }>): ReactNode {
  return (
    <Link href={href} className="flex flex-col items-stretch">
      {children}
    </Link>
  );
}

/**
 * Signed-in visitors land back on the index page after logging in, so offer
 * them a way out of the session from here.
 */
export default function LogoutLink(): ReactElement | null {
  const currentUser: UserData | null = useCurrentUser();

  if (!currentUser) {
    return null;
  }

  return <SignOutButton logout_page_href="/auth/logout" Link={NextLink} />;
}
