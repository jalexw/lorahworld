"use client";

import type TimeSyncEventsStore from "@/lib/TimeSyncEventsStore";
import { createContext, type RefObject } from "react";

export const ServerTimeSyncStoreContext =
  createContext<RefObject<TimeSyncEventsStore | null> | null>(null);
