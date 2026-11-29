import "server-only";
import type { ReactElement } from "react";
import IndexPageView from "./IndexPageView";
import renderAtRequestTime from "@/lib/static-export/renderAtRequestTime";

export default async function IndexPage(): Promise<ReactElement> {
  await renderAtRequestTime();

  return <IndexPageView />
}
