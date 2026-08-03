"use client";

import type { ReactElement } from "react";
import { Button } from "@schemavaults/ui";
import { TriangleAlert } from "lucide-react";
import Link from "next/link";
import useInsecureDevUidAuthIsAllowed from "@/hooks/useInsecureDevUidAuthIsAllowed";

/**
 * In production the login/register OAuth flows land the user on /connect, so
 * the index page only needs <AuthActionButtons />. When the insecure
 * self-supplied Player UID dev flow is enabled there is no auth server to
 * bounce off of, so offer a direct link to /connect instead.
 */
export default function InsecureDevConnectLink(): ReactElement | null {
  const allow_insecure_dev_uid: boolean = useInsecureDevUidAuthIsAllowed();

  if (!allow_insecure_dev_uid) {
    return null;
  }

  return (
    <div className="flex flex-col items-center gap-1">
      <Link href="/connect" className="flex flex-col items-stretch">
        <Button
          variant="outline"
          className="w-full hover:cursor-pointer flex flex-row gap-2 flex-nowrap"
        >
          <TriangleAlert className="h-4 w-4" /> Connect without signing in
        </Button>
      </Link>
      <p className="text-xs text-muted-foreground">
        Insecure dev auth is enabled — pick your own Player UID.
      </p>
    </div>
  );
}
