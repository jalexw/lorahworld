"use client";

import type { ReactElement } from "react";
import Image from "next/image";
import unicornIcon from "@/app/icon.png";

/** The unicorn from the favicon, as the dashboard sidebar's brand logo. */
export default function GameDashboardLogo(): ReactElement {
  return (
    <Image
      src={unicornIcon}
      alt="Lorahworld"
      width={32}
      height={32}
      priority
      className="h-8 w-8"
    />
  );
}
