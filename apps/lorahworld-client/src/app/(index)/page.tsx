import "server-only";
import type { ReactElement } from "react";
import IndexPageView from "./IndexPageView";

export default async function IndexPage(): Promise<ReactElement> {
  return <IndexPageView />
}
