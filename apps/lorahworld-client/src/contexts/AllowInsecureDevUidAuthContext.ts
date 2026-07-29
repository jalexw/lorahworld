"use client";

import { createContext } from "react";

export const AllowInsecureDevUidAuthContext = createContext<boolean | null>(null);

export default AllowInsecureDevUidAuthContext;
