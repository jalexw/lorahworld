import "server-only";
import type { ReactElement, ReactNode } from "react"
import ClientGlobalProviders from './client-global-providers';
import { type AppId, getAppEnvironment, getSchemavaultsClientApplicationId, type SchemaVaultsAppEnvironment } from "@schemavaults/auth-server-sdk";
import { connection } from "next/server";
import isInsecureDevUidAuthAllowed from "@/lib/config/InsecureDevUidAuth";

export const metadata = {
  title: `${process.env.NODE_ENV === 'development' ? "[DEV] " : ""}Lorahworld`,
  description: 'A game built for Lorah with love',
}

export default async function RootLayout({
  children,
}: {
  children: ReactNode
  }): Promise<ReactElement> {
  await connection();
  const client_app_id: AppId = getSchemavaultsClientApplicationId();
  const environment: SchemaVaultsAppEnvironment = getAppEnvironment();
  const allow_insecure_dev_uid: boolean = isInsecureDevUidAuthAllowed();

  return (
    <html lang="en" className="w-screen h-screen">
      <body className="w-screen h-screen">
        <ClientGlobalProviders
          environment={environment}
          app_id={client_app_id}
          allow_insecure_dev_uid={allow_insecure_dev_uid}
        >
          {children}
        </ClientGlobalProviders>
      </body>
    </html>
  )
}
