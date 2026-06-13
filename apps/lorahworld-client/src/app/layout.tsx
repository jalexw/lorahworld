import type { ReactElement, ReactNode } from "react"
import ClientGlobalProviders from './client-global-providers';

export const metadata = {
  title: `${process.env.NODE_ENV === 'development' ? "[DEV] " : ""}Lorahworld`,
  description: 'A game built for Lorah with love',
}

export default function RootLayout({
  children,
}: {
  children: ReactNode
}): ReactElement {
  return (
    <html lang="en" className="w-screen h-screen">
      <body className="w-screen h-screen">
        <ClientGlobalProviders>{children}</ClientGlobalProviders>
      </body>
    </html>
  )
}
