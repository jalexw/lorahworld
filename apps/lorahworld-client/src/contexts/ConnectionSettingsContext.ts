"use client";

import type { ConnectionSettingsFormData } from "@/lib/ConnectionSettings";
import { createContext } from "react";

export const ConnectionSettingsContext = createContext<ConnectionSettingsFormData | null>(null);

export default ConnectionSettingsContext;
